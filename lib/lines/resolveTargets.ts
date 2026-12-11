import { normalizeName, stripParens } from "@/lib/sign/normalize";
import type { KoText } from "@/types/contracts";
import type { InoutTag, WeekTag } from "./client";
import { branchTargets, lineRef, platformTargets, stationText, type DirectionTargets } from "./direction";
import {
  findStationCd,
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
};

export type SeoulDeps = {
  fetchStationList(): Promise<unknown>;
  fetchTimetable(stationCd: string, weekTag: WeekTag, inoutTag: InoutTag): Promise<unknown>;
};

export type TargetResolver = (ride: RideQuery, nowIso: string) => Promise<RideTargets>;

type Stations = { rows: StationRow[]; en: Record<string, string> };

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

export function createTargetResolver(deps: SeoulDeps | null): TargetResolver {
  if (deps === null) return async (ride) => lineData(ride);

  const stationCache = new Map<string, Promise<Stations>>();
  const timetableCache = new Map<string, Promise<TimetableRow[]>>();

  const loadStations = () =>
    memoize(stationCache, "all", async () => {
      const rows = parseStationList(await deps.fetchStationList());
      if (rows === null) throw new ParseFailed();
      return { rows, en: stationEnMap(rows) };
    });

  const loadTimetable = (stationCd: string, weekTag: WeekTag, inoutTag: InoutTag) =>
    memoize(timetableCache, `${stationCd}|${weekTag}|${inoutTag}`, async () => {
      const rows = parseTimetable(await deps.fetchTimetable(stationCd, weekTag, inoutTag));
      if (rows === null) throw new ParseFailed();
      return rows;
    });

  async function fromTimetable(ride: RideQuery, nowIso: string): Promise<RideTargets | null> {
    const stations = await loadStations();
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

    const text = (name: string): KoText => {
      const ko = stripParens(name);
      const en = stations.en[normalizeName(ko)];
      return en ? { ko, en } : stationText(ko);
    };
    const { branch, platform } = targetsFromTimetable({
      line: lineRef(ride.lineName),
      from: text(ride.from),
      to: text(ride.to),
      next: ride.next ? text(ride.next) : null,
      destinations,
      text,
    });
    return { branch, platform, source: "timetable" };
  }

  return async (ride, nowIso) => {
    try {
      return (await fromTimetable(ride, nowIso)) ?? lineData(ride);
    } catch {
      return lineData(ride);
    }
  };
}
