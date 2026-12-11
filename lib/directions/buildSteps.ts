import { branchTargets, lineRef, platformTargets, stationText, type DirectionTargets } from "@/lib/lines/direction";
import type { RideTargets } from "@/lib/lines/resolveTargets";
import { normalizeName } from "@/lib/sign/normalize";
import type {
  KoText,
  LatLng,
  LineRef,
  Origin,
  Route,
  RouteStep,
  SignCheckTarget,
  StationAccess,
  Venue,
} from "@/types/contracts";
import type { EnNames } from "./pairNames";
import type { ParsedRide, ParsedTransit, ParsedWalk } from "./parseKakao";

export type BuildRouteInput = {
  origin: Origin;
  venue: Venue;
  transit: ParsedTransit;
  originWalk: ParsedWalk | null;
  arrivalWalk: ParsedWalk | null;
  now: string;
  providerName: string;
  enNames?: EnNames | null;
  rideTargets?: (RideTargets | null)[];
};

/** id·index·signCheck 전의 단계. 번호를 붙일 때 targets로 signCheck를 만든다 */
type Draft = Omit<RouteStep, "id" | "index" | "signCheck"> & { targets?: DirectionTargets };

/** "광화문 Gwanghwamun". 영문 표기가 없으면 한국어만 */
function label(t: KoText): string {
  return t.en === t.ko ? t.ko : `${t.ko} ${t.en}`;
}

/** "마천 (Macheon)". 영문 표기가 없으면 한국어만 */
function paren(t: KoText): string {
  return t.en === t.ko ? t.ko : `${t.ko} (${t.en})`;
}

type Namer = {
  station(name: string): KoText;
  line(lineName: string): LineRef;
  targets(t: DirectionTargets): DirectionTargets;
};

function lookup(table: Record<string, string> | undefined, key: string): string | undefined {
  return table && Object.hasOwn(table, key) ? table[key] : undefined;
}

function namer(enNames: EnNames | null | undefined): Namer {
  const withEn = (t: KoText): KoText => {
    const en = lookup(enNames?.stations, normalizeName(t.ko));
    return en === undefined ? t : { ko: t.ko, en };
  };
  return {
    station: (name) => withEn(stationText(name)),
    line: (lineName) =>
      lineRef(lineName) ?? {
        id: lineName,
        name: { ko: lineName, en: lookup(enNames?.lines, lineName) ?? lineName },
        color: "#888888",
      },
    targets: (t) => ({
      ...t,
      follow: t.follow.map(withEn),
      avoid: t.avoid.map(withEn),
      toward: t.toward && withEn(t.toward),
    }),
  };
}

const toward = (t: KoText): KoText => ({ ko: `${t.ko} 방면`, en: `Toward ${t.en}` });
const bound = (t: KoText): KoText => ({ ko: `${t.ko}행`, en: `Bound for ${t.en}` });
const exitSign = (no: string): KoText => ({ ko: `${no}번 출구`, en: `Exit ${no}` });

export class PathBuilder {
  readonly path: LatLng[] = [];
  append(points: LatLng[]): { start: number; end: number } {
    let start = -1;
    for (const p of points) {
      const last = this.path.at(-1);
      if (!last || last.lat !== p.lat || last.lng !== p.lng) this.path.push(p);
      if (start < 0) start = this.path.length - 1;
    }
    return { start, end: this.path.length - 1 };
  }
}

function signCheck(stepId: string, kind: SignCheckTarget["kind"], line: LineRef, at: KoText, t: DirectionTargets): SignCheckTarget {
  return { stepId, kind, line, atStation: at, follow: t.follow, avoid: t.avoid, evidenceEn: t.evidenceEn };
}

function rideSteps(
  ride: ParsedRide,
  anchor: LatLng,
  pathIndex: number,
  rideEnd: { anchor: LatLng; pathIndex: number },
  names: Namer,
  given: RideTargets | null,
): Draft[] {
  const line = names.line(ride.lineName);
  const from = ride.stops[0];
  const to = ride.stops[ride.stops.length - 1];
  const next = ride.stops[1];
  const station = names.station(from);
  const alightAt = names.station(to);
  const firstStop = next !== undefined ? names.station(next) : undefined;
  const platform = names.targets(given?.platform ?? platformTargets(ride.lineName, from, to, next));
  const branch = names.targets(given?.branch ?? branchTargets(ride.lineName, from, to, next));
  const destGap = branch.dataGaps.includes("trainDestination");
  const destination = !destGap && branch.follow.length === 1 ? branch.follow[0] : undefined;
  const express = ride.trainTypes.length === 1 && ride.trainTypes[0] === "급행";
  const aim = destination ?? platform.toward ?? firstStop;
  const sideAvoid = platform.avoid[0];

  const platformStep: Draft = {
    kind: "platform_direction",
    titleEn: aim ? `Find the platform toward ${aim.en}` : `Find the ${line.name.en} platform`,
    instructionEn:
      (aim ? `Follow signs for ${paren(aim)}.` : `Follow signs for ${line.name.en}.`) +
      (sideAvoid ? ` Do not go to the ${paren(sideAvoid)} side.` : ""),
    lookFor: platform.follow.map(toward),
    avoid: platform.avoid.map(toward),
    staffPhrase: destination
      ? { ko: `${destination.ko} 가는 열차 타는 곳이 여기 맞나요?`, en: `Is this the platform for trains to ${destination.en}?` }
      : aim
        ? { ko: `${aim.ko} 방면 타는 곳이 여기 맞나요?`, en: `Is this the platform toward ${aim.en}?` }
        : { ko: `${line.name.ko} 타는 곳이 여기 맞나요?`, en: `Is this the ${line.name.en} platform?` },
    line,
    station,
    ...(platform.toward ? { toward: platform.toward } : {}),
    anchor,
    pathIndex,
    advance: "manual",
    dataGaps: [],
    targets: platform,
  };

  const expressNote = express ? "Take an express (급행) train only. " : "";
  const sameAvoid = branch.avoid[0];
  let boardTitle: string;
  let boardInstruction: string;
  let boardLookFor: KoText[];
  if (destGap) {
    const nextLabel = firstStop ? paren(firstStop) : "your next stop";
    boardTitle = firstStop ? `Board the train toward ${label(firstStop)}` : `Board a ${line.name.en} train`;
    boardInstruction = `${expressNote}Board the train whose next stop is ${nextLabel}.`;
    boardLookFor = branch.follow.map(toward);
  } else {
    boardTitle = `Board a train bound for ${branch.follow.map(label).join(" or ")}`;
    boardInstruction =
      `${expressNote}Only board trains marked ${branch.follow.map(paren).join(" or ")}.` +
      (sameAvoid ? ` Do not board trains marked ${paren(sameAvoid)}.` : "");
    boardLookFor = branch.follow.map(bound);
  }
  if (express) boardLookFor = [...boardLookFor, { ko: "급행", en: "Express" }];

  const boardStep: Draft = {
    kind: "board",
    titleEn: boardTitle,
    instructionEn: boardInstruction,
    lookFor: boardLookFor,
    avoid: branch.avoid.map(bound),
    staffPhrase: { ko: `이 열차 ${alightAt.ko}역에 가나요?`, en: `Does this train go to ${alightAt.en} Station?` },
    line,
    station,
    ...(destination ? { trainDestination: destination } : {}),
    ...(firstStop ? { firstStop } : {}),
    anchor,
    pathIndex,
    advance: "manual",
    dataGaps: destGap ? ["trainDestination"] : [],
    targets: branch,
  };

  const stopsTotal = ride.stops.length - 1;
  const rideStep: Draft = {
    kind: "ride",
    titleEn: `Ride ${stopsTotal} ${stopsTotal === 1 ? "stop" : "stops"}${express ? " (express)" : ""} to ${label(alightAt)}`,
    instructionEn: `Stay on until ${label(alightAt)}.`,
    lookFor: [alightAt],
    avoid: [],
    staffPhrase: {
      ko: `${alightAt.ko}역에서 내려야 해요. 몇 정거장 남았어요?`,
      en: `I need to get off at ${alightAt.en}. How many stops are left?`,
    },
    line,
    stopsTotal,
    alightAt,
    anchor: rideEnd.anchor,
    pathIndex: rideEnd.pathIndex,
    advance: "manual",
    dataGaps: [],
  };

  return [platformStep, boardStep, rideStep];
}

export function findAccess(venue: Venue, stationName: string): StationAccess | undefined {
  const key = normalizeName(stationName);
  return venue.access.find((a) => normalizeName(a.station.ko) === key);
}

export type StepDraft = Omit<RouteStep, "id" | "index" | "signCheck">;

export function venueWalkStep(venue: Venue, pathIndex: number, instructionEn: string): StepDraft {
  return {
    kind: "walk",
    titleEn: `Walk to ${venue.name.en}`,
    instructionEn,
    lookFor: [venue.name],
    avoid: [],
    staffPhrase: { ko: `${venue.name.ko}에 어떻게 가요?`, en: `How do I get to ${venue.name.en}?` },
    anchor: venue.location,
    pathIndex,
    advance: "geofence",
    radiusM: venue.arrivalRadiusM,
    dataGaps: [],
  };
}

export function arriveStep(venue: Venue, pathIndex: number): StepDraft {
  return {
    kind: "arrive",
    titleEn: `You're at ${venue.name.en}`,
    instructionEn: "Ask about restrooms, the fan club booth, or MD.",
    lookFor: [],
    avoid: [],
    staffPhrase: { ko: `${venue.name.ko} 입구가 어디예요?`, en: `Where is the ${venue.name.en} entrance?` },
    anchor: venue.location,
    pathIndex,
    advance: "manual",
    dataGaps: [],
  };
}

export function buildRoute(input: BuildRouteInput): Route {
  const { origin, venue, transit, originWalk, arrivalWalk, now, providerName } = input;
  const names = namer(input.enNames);
  const rides = transit.segments.filter((s): s is ParsedRide => s.kind === "ride");
  if (rides.length === 0) throw new Error("buildRoute: transit has no subway ride");
  const firstRide = rides[0];
  const lastRide = rides[rides.length - 1];

  const pb = new PathBuilder();
  pb.append(originWalk ? originWalk.points : [origin.location]);
  const segRanges = transit.segments.map((seg) => pb.append(seg.points));
  const arrival = pb.append(arrivalWalk ? arrivalWalk.points : [venue.location]);
  const lastIndex = pb.path.length - 1;

  const rideStart = (i: number) => ({ anchor: transit.segments[i].points[0], pathIndex: segRanges[i].start });
  const targetsFor = (seg: ParsedRide) => input.rideTargets?.[rides.indexOf(seg)] ?? null;
  const rideEnd = (i: number) => ({ anchor: transit.segments[i].points.at(-1)!, pathIndex: segRanges[i].end });

  const drafts: Draft[] = [];
  const firstIdx = transit.segments.indexOf(firstRide);
  const { anchor: a0, pathIndex: p0 } = rideStart(firstIdx);
  const line0 = names.line(firstRide.lineName);
  const st0 = names.station(firstRide.stops[0]);
  const exit0 = originWalk?.exitNo ?? null;
  const entranceAsk: KoText = { ko: `${st0.ko}역 들어가는 입구가 어디예요?`, en: `Where is the entrance to ${st0.en} Station?` };
  const stationSign: KoText = { ko: `${st0.ko}역`, en: `${st0.en} Station` };
  const walkAbout = originWalk ? `Walk about ${Math.round(originWalk.distanceM / 10) * 10} m to ` : "Walk to ";

  drafts.push({
    kind: "walk",
    titleEn: exit0 ? `Walk to ${st0.en} Station, Exit ${exit0}` : `Walk to ${st0.en} Station`,
    instructionEn: exit0
      ? `${walkAbout}Exit ${exit0} of ${st0.en} Station (${line0.name.en}).`
      : `${walkAbout}${st0.en} Station (${line0.name.en}).`,
    lookFor: exit0 ? [stationSign, exitSign(exit0)] : [stationSign],
    avoid: [],
    staffPhrase: exit0
      ? { ko: `${st0.ko}역 ${exit0}번 출구가 어디예요?`, en: `Where is Exit ${exit0} of ${st0.en} Station?` }
      : entranceAsk,
    station: st0,
    ...(exit0 ? { exitNo: exit0 } : {}),
    anchor: a0,
    pathIndex: p0,
    advance: "geofence",
    radiusM: 30,
    dataGaps: exit0 ? [] : ["exitNo"],
  });

  drafts.push({
    kind: "station_entrance",
    titleEn: exit0 ? `Go down at Exit ${exit0}` : `Go down into ${st0.en} Station`,
    instructionEn: `Take the stairs or elevator down into ${st0.en} Station.`,
    lookFor: [{ ko: `${st0.ko}역 ${line0.name.ko}`, en: `${st0.en} Station, ${line0.name.en}` }],
    avoid: [],
    staffPhrase: exit0 ? { ko: `${line0.name.ko} 타는 곳이 어디예요?`, en: `Where do I take ${line0.name.en}?` } : entranceAsk,
    station: st0,
    ...(exit0 ? { exitNo: exit0 } : {}),
    anchor: a0,
    pathIndex: p0,
    advance: "manual",
    dataGaps: exit0 ? [] : ["exitNo"],
  });

  drafts.push({
    kind: "transit_card",
    titleEn: "Get your transit card ready",
    instructionEn: "Tap a T-money card at the gate. No card? Buy a single-journey ticket at the machine (English menu).",
    lookFor: [
      { ko: "승차권 발매기", en: "Ticket machine" },
      { ko: "교통카드 충전", en: "Card top-up" },
    ],
    avoid: [],
    staffPhrase: { ko: "교통카드는 어디서 사거나 충전해요?", en: "Where can I buy or top up a transit card?" },
    station: st0,
    anchor: a0,
    pathIndex: p0,
    advance: "manual",
    dataGaps: [],
  });

  const firstRideSteps = rideSteps(firstRide, a0, p0, rideEnd(firstIdx), names, targetsFor(firstRide));
  const aim0 = firstRideSteps[1].trainDestination ?? firstRideSteps[0].toward;
  drafts.push({
    kind: "fare_gate",
    titleEn: "Pass the fare gate",
    instructionEn: "Tap your card on the gate reader and walk through.",
    lookFor: [{ ko: "타는 곳", en: "Platforms" }, line0.name],
    avoid: [],
    staffPhrase: aim0
      ? { ko: `${line0.name.ko} ${aim0.ko} 방면 타는 곳이 어디예요?`, en: `Where is the ${line0.name.en} platform toward ${aim0.en}?` }
      : { ko: `${line0.name.ko} 타는 곳이 어디예요?`, en: `Where is the ${line0.name.en} platform?` },
    line: line0,
    station: st0,
    anchor: a0,
    pathIndex: p0,
    advance: "manual",
    dataGaps: [],
  });
  drafts.push(...firstRideSteps);

  for (let i = firstIdx + 1; i < transit.segments.length; i++) {
    const seg = transit.segments[i];
    if (seg.kind === "ride") {
      const start = rideStart(i);
      drafts.push(...rideSteps(seg, start.anchor, start.pathIndex, rideEnd(i), names, targetsFor(seg)));
      continue;
    }
    const nextIdx = transit.segments.findIndex((s, k) => k > i && s.kind === "ride");
    if (nextIdx < 0) continue;
    const nextRide = transit.segments[nextIdx] as ParsedRide;
    const line = names.line(nextRide.lineName);
    const at = names.station(seg.station);
    const start = rideStart(nextIdx);
    drafts.push({
      kind: "transfer",
      titleEn: `Transfer to ${line.name.en} at ${at.ko}`,
      instructionEn: `Get off at ${label(at)} and follow the ${line.name.en} signs.`,
      lookFor: [{ ko: `${line.name.ko} 갈아타는 곳`, en: `Transfer to ${line.name.en}` }],
      avoid: [],
      staffPhrase: { ko: `${line.name.ko} 갈아타는 곳이 어디예요?`, en: `Where do I transfer to ${line.name.en}?` },
      line,
      station: at,
      alightAt: at,
      anchor: start.anchor,
      pathIndex: start.pathIndex,
      advance: "manual",
      dataGaps: [],
    });
  }

  const lastStop = lastRide.stops[lastRide.stops.length - 1];
  const stEnd = names.station(lastStop);
  const access = findAccess(venue, lastStop);
  const exitNo = access?.exitNo ?? arrivalWalk?.exitNo ?? null;
  const lastIdx = transit.segments.lastIndexOf(lastRide);
  drafts.push({
    kind: "exit",
    titleEn: exitNo ? `Leave by Exit ${exitNo}` : "Leave the station",
    instructionEn: exitNo
      ? `Tap your card at the gate again and follow signs to Exit ${exitNo}.`
      : "Tap your card at the gate again and follow signs for the way out.",
    lookFor: exitNo ? [{ ko: "나가는 곳", en: "Way out" }, exitSign(exitNo)] : [{ ko: "나가는 곳", en: "Way out" }],
    avoid: [],
    staffPhrase: exitNo
      ? { ko: `${exitNo}번 출구가 어디예요?`, en: `Where is Exit ${exitNo}?` }
      : {
          ko: `${stEnd.ko}역에서 ${venue.name.ko} 가려면 몇 번 출구로 나가요?`,
          en: `Which exit of ${stEnd.en} Station do I take for ${venue.name.en}?`,
        },
    station: stEnd,
    ...(exitNo ? { exitNo } : {}),
    anchor: access?.exitLocation ?? rideEnd(lastIdx).anchor,
    pathIndex: arrival.start,
    advance: "geofence",
    radiusM: 40,
    dataGaps: exitNo ? [] : ["exitNo"],
  });

  drafts.push(
    venueWalkStep(
      venue,
      lastIndex,
      arrivalWalk
        ? `Walk about ${Math.max(1, Math.round(arrivalWalk.durationSec / 60))} minutes to ${venue.name.en}.`
        : `Walk to ${venue.name.en}.`,
    ),
  );
  drafts.push(arriveStep(venue, lastIndex));

  const steps: RouteStep[] = drafts.map(({ targets, ...d }, index) => {
    const id = `s${String(index).padStart(2, "0")}`;
    const step: RouteStep = { id, index, ...d };
    if (targets && (d.kind === "platform_direction" || d.kind === "board")) {
      step.signCheck = signCheck(id, d.kind, d.line!, d.station!, targets);
    }
    return step;
  });

  const lines: LineRef[] = [];
  for (const r of rides) {
    const l = names.line(r.lineName);
    if (!lines.some((x) => x.id === l.id)) lines.push(l);
  }
  const transferMeters = transit.segments.reduce((sum, s) => sum + (s.kind === "transfer" ? s.distanceM : 0), 0);

  return {
    id: `route-${venue.id}-${now}`,
    venueId: venue.id,
    origin,
    createdAt: now,
    summary: {
      totalMinutes: Math.round(transit.totalSec / 60),
      transfers: transit.transfers,
      walkMeters: (originWalk?.distanceM ?? 0) + transferMeters + (arrivalWalk?.distanceM ?? 0),
      lines,
      mode: "subway",
    },
    path: pb.path,
    steps,
    provider: { name: providerName, fetchedAt: now },
  };
}
