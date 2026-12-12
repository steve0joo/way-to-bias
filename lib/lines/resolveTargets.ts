import { normalizeName, stripParens } from "@/lib/sign/normalize";
import type { KoText } from "@/types/contracts";
import { confirmToward, parseArrivals } from "./arrivals";
import type { InoutTag, WeekTag } from "./client";
import { branchTargets, lineRef, platformTargets, stationText, type DirectionTargets } from "./direction";
import { loopSide, type LoopSide } from "./loop";
import {
  findStationCd,
  linesAtStation,
  parseStationList,
  parseTimetable,
  stationEnMap,
  weekTagFor,
  type StationRow,
  type TimetableRow,
} from "./seoulData";
import { destinationsFromTimetables, targetsFromTimetable } from "./timetable";

export type RideQuery = {
  lineName: string;
  from: string;
  to: string;
  next?: string;
  expressOnly: boolean;
};

export type RideTargets = {
  branch: DirectionTargets;
  platform: DirectionTargets;
  source: "timetable" | "line-data";
  linesAtBoarding?: KoText[];
  loop?: LoopSide;
};

type TimetableDeps = {
  fetchStationList(): Promise<unknown>;
  fetchTimetable(stationCd: string, weekTag: WeekTag, inoutTag: InoutTag): Promise<unknown>;
};

export type SeoulDeps = Partial<TimetableDeps> & {
  fetchArrivals?(stationName: string): Promise<unknown>;
};

export type TargetResolver = (ride: RideQuery, nowIso: string) => Promise<RideTargets>;

type Stations = { rows: StationRow[]; en: Record<string, string> };

type StationNaming = (name: string) => KoText;

type Found = { targets: RideTargets; text: StationNaming };

type TargetFinder = (ride: RideQuery, nowIso: string) => Promise<Found>;

class ParseFailed extends Error {}

function lineData(ride: RideQuery): RideTargets {
  return {
    branch: branchTargets(ride.lineName, ride.from, ride.to, ride.next),
    platform: platformTargets(ride.lineName, ride.from, ride.to, ride.next),
    source: "line-data",
  };
}

function memoize<T>(cache: Map<string, Promise<T>>, key: string, load: () => Promise<T>): Promise<T> {
  const cached = cache.get(key);
  if (cached) return cached;
  const pending = load();
  cache.set(key, pending);
  pending.catch(() => cache.delete(key));
  return pending;
}

function label(t: KoText): string {
  return t.en === t.ko ? t.ko : `${t.ko} ${t.en}`;
}

function withAvoid(targets: DirectionTargets, names: KoText[]): DirectionTargets {
  const taken = new Set([...targets.follow, ...targets.avoid].map((t) => normalizeName(t.ko)));
  const added = names.filter((t) => {
    const key = normalizeName(t.ko);
    if (taken.has(key)) return false;
    taken.add(key);
    return true;
  });
  return added.length === 0 ? targets : { ...targets, avoid: [...targets.avoid, ...added] };
}

function onLoop(
  targets: Pick<RideTargets, "branch" | "platform">,
  loop: LoopSide,
  reverseDestinations: string[],
  from: KoText,
  to: KoText,
): Pick<RideTargets, "branch" | "platform"> {
  const bothWays = new Set(reverseDestinations.map(normalizeName));
  const oneWay = (names: KoText[]) => names.filter((t) => !bothWays.has(normalizeName(t.ko)));
  const dropped = targets.branch.follow.filter((t) => bothWays.has(normalizeName(t.ko)));
  const trains = `Seoul Open Data timetable: ${label(loop.follow)} trains`;
  const warning =
    dropped.length === 0
      ? ""
      : ` Trains in both directions can show ${dropped.map(label).join(" or ")}, so do not go by that name.`;
  return {
    branch: {
      ...targets.branch,
      follow: oneWay(targets.branch.follow),
      evidenceEn: `${trains} run from ${label(from)} to ${label(to)}.${warning}`,
    },
    platform: {
      ...targets.platform,
      follow: oneWay(targets.platform.follow),
      evidenceEn: `${trains} leave ${label(from)} on this side.`,
    },
  };
}

async function withLiveToward(
  ride: RideQuery,
  targets: RideTargets,
  fetchArrivals: (stationName: string) => Promise<unknown>,
  text: StationNaming,
): Promise<RideTargets> {
  if (!ride.next) return targets;
  try {
    const arrivals = parseArrivals(await fetchArrivals(normalizeName(ride.from)), ride.lineName);
    const confirmed = arrivals && confirmToward(arrivals, ride.next);
    if (!arrivals || !confirmed) return targets;
    const from = label(text(ride.from));
    const next = label(targets.platform.toward ?? text(ride.next));
    const evidenceEn = `${targets.platform.evidenceEn} Live arrivals at ${from} show trains toward ${next}.`;
    const oppositeToward = arrivals
      .filter((a) => confirmed.updn !== "" && a.updn !== "" && a.updn !== confirmed.updn)
      .map((a) => stationText(a.toward));
    return { ...targets, platform: withAvoid({ ...targets.platform, evidenceEn }, oppositeToward) };
  } catch {
    return targets;
  }
}

export function createTargetResolver(deps: SeoulDeps | null): TargetResolver {
  const findTargets = timetableFinder(deps);
  const fetchArrivals = deps?.fetchArrivals;
  return async (ride, nowIso) => {
    const { targets, text } = await findTargets(ride, nowIso);
    return fetchArrivals ? withLiveToward(ride, targets, fetchArrivals, text) : targets;
  };
}

function timetableFinder(deps: SeoulDeps | null): TargetFinder {
  if (!deps?.fetchStationList || !deps.fetchTimetable) return async (ride) => ({ targets: lineData(ride), text: stationText });
  const { fetchStationList, fetchTimetable } = deps;

  const stationCache = new Map<string, Promise<Stations>>();
  const timetableCache = new Map<string, Promise<TimetableRow[]>>();

  const loadStations = () =>
    memoize(stationCache, "all", async () => {
      const rows = parseStationList(await fetchStationList());
      if (rows === null) throw new ParseFailed();
      return { rows, en: stationEnMap(rows) };
    });

  const loadTimetable = (stationCd: string, weekTag: WeekTag, inoutTag: InoutTag) =>
    memoize(timetableCache, `${stationCd}|${weekTag}|${inoutTag}`, async () => {
      const rows = parseTimetable(await fetchTimetable(stationCd, weekTag, inoutTag));
      if (rows === null) throw new ParseFailed();
      return rows;
    });

  const namingOf =
    (stations: Stations): StationNaming =>
    (name) => {
      const ko = stripParens(name);
      const en = stations.en[normalizeName(ko)];
      return en ? { ko, en } : stationText(ko);
    };

  async function fromTimetable(ride: RideQuery, nowIso: string, stations: Stations): Promise<RideTargets | null> {
    const boardCd = findStationCd(stations.rows, ride.lineName, ride.from);
    const alightCd = findStationCd(stations.rows, ride.lineName, ride.to);
    if (boardCd === null || alightCd === null) return null;

    const weekTag = weekTagFor(nowIso);
    const [board1, board2, alight1, alight2] = await Promise.all([
      loadTimetable(boardCd, weekTag, "1"),
      loadTimetable(boardCd, weekTag, "2"),
      loadTimetable(alightCd, weekTag, "1"),
      loadTimetable(alightCd, weekTag, "2"),
    ]);
    const destinations = destinationsFromTimetables(
      { board: { "1": board1, "2": board2 }, alight: { "1": alight1, "2": alight2 } },
      { expressOnly: ride.expressOnly },
    );
    if (destinations === null) return null;

    const text = namingOf(stations);
    const { branch, platform } = targetsFromTimetable({
      line: lineRef(ride.lineName),
      from: text(ride.from),
      to: text(ride.to),
      next: ride.next ? text(ride.next) : null,
      destinations,
      text,
    });
    const lineDataAvoid = platformTargets(ride.lineName, ride.from, ride.to, ride.next).avoid;
    const sided = { branch, platform: withAvoid(platform, lineDataAvoid) };
    const loop = loopSide(ride.lineName, ride.from, ride.to, destinations.tag);
    if (!loop) return { ...sided, source: "timetable" };
    return { ...onLoop(sided, loop, destinations.reverse, text(ride.from), text(ride.to)), source: "timetable", loop };
  }

  async function targetsWith(ride: RideQuery, nowIso: string, stations: Stations): Promise<RideTargets> {
    try {
      return (await fromTimetable(ride, nowIso, stations)) ?? lineData(ride);
    } catch {
      return lineData(ride);
    }
  }

  return async (ride, nowIso) => {
    let stations: Stations;
    try {
      stations = await loadStations();
    } catch {
      return { targets: lineData(ride), text: stationText };
    }
    const targets = await targetsWith(ride, nowIso, stations);
    const lines = linesAtStation(stations.rows, ride.from);
    return { targets: lines.length === 0 ? targets : { ...targets, linesAtBoarding: lines }, text: namingOf(stations) };
  };
}
