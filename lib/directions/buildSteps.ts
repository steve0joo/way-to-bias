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
import type {
  ParsedBus,
  ParsedLinkWalk,
  ParsedRide,
  ParsedSegment,
  ParsedTransit,
  ParsedTransitRoute,
  ParsedWalk,
} from "./parseKakao";

export type BuildRouteInput = {
  origin: Origin;
  venue: Venue;
  transit: ParsedTransit | ParsedTransitRoute;
  originWalk: ParsedWalk | null;
  arrivalWalk: ParsedWalk | null;
  now: string;
  providerName: string;
  enNames?: EnNames | null;
  rideTargets?: (RideTargets | null)[];
};

type Draft = Omit<RouteStep, "id" | "index" | "signCheck"> & {
  targets?: DirectionTargets;
  check?: Omit<SignCheckTarget, "stepId">;
};

function label(t: KoText): string {
  return t.en === t.ko ? t.ko : `${t.ko} ${t.en}`;
}

function beforePeriod(name: string): string {
  return name.endsWith(".") ? name.slice(0, -1) : name;
}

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
  const loopFollow = given?.loop ? [given.loop.follow] : [];
  const loopAvoid = given?.loop ? [given.loop.avoid] : [];
  const destination =
    !destGap && loopFollow.length === 0 && branch.follow.length === 1 ? branch.follow[0] : undefined;
  const express = ride.trainTypes.length === 1 && ride.trainTypes[0] === "급행";
  const aim = destination ?? platform.toward ?? firstStop;
  const sideAvoid = platform.avoid[0];
  const withLoop = (t: DirectionTargets): DirectionTargets => ({
    ...t,
    follow: [...loopFollow, ...t.follow],
    avoid: [...t.avoid, ...loopAvoid],
  });

  const platformStep: Draft = {
    kind: "platform_direction",
    titleEn: aim ? `Platform to ${aim.en}` : `${line.name.en} platform`,
    instructionEn:
      (aim ? `Follow signs for ${paren(aim)}.` : `Follow signs for ${line.name.en}.`) +
      (sideAvoid ? ` Do not go to the ${paren(sideAvoid)} side.` : ""),
    lookFor: [...loopFollow, ...platform.follow.map(toward)],
    avoid: [...platform.avoid.map(toward), ...loopAvoid],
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
    targets: withLoop(platform),
  };

  const expressNote = express ? "Take an express (급행) train only. " : "";
  const sameAvoid = branch.avoid[0];
  let boardTitle: string;
  let boardInstruction: string;
  let boardLookFor: KoText[];
  if (destGap) {
    const nextLabel = firstStop ? paren(firstStop) : "your next stop";
    boardTitle = firstStop ? `Board the train to ${firstStop.en}` : `Board a ${line.name.en} train`;
    boardInstruction = `${expressNote}Board the train whose next stop is ${nextLabel}.`;
    boardLookFor = branch.follow.map(toward);
  } else {
    const marked = [...loopFollow, ...branch.follow];
    boardTitle =
      marked.length >= 3 && firstStop
        ? `Board the train to ${firstStop.en}`
        : `Board the ${marked.map((f) => f.en).join(" or ")} train`;
    boardInstruction =
      `${expressNote}Only board trains marked ${marked.map(paren).join(" or ")}.` +
      (sameAvoid ? ` Do not board trains marked ${paren(sameAvoid)}.` : "");
    boardLookFor = branch.follow.map(bound);
  }
  if (express) boardLookFor = [...boardLookFor, { ko: "급행", en: "Express" }];

  const boardStep: Draft = {
    kind: "board",
    titleEn: boardTitle,
    instructionEn: boardInstruction,
    lookFor: [...loopFollow, ...boardLookFor],
    avoid: [...branch.avoid.map(bound), ...loopAvoid],
    staffPhrase: { ko: `이 열차 ${alightAt.ko}역에 가나요?`, en: `Does this train go to ${alightAt.en} Station?` },
    line,
    station,
    ...(destination ? { trainDestination: destination } : {}),
    ...(firstStop ? { firstStop } : {}),
    anchor,
    pathIndex,
    advance: "manual",
    dataGaps: destGap ? ["trainDestination"] : [],
    targets: withLoop(branch),
  };

  const stopsTotal = ride.stops.length - 1;
  const rideStep: Draft = {
    kind: "ride",
    titleEn: `Ride ${stopsTotal} ${stopsTotal === 1 ? "stop" : "stops"}${express ? " (express)" : ""} to ${alightAt.en}`,
    instructionEn: `Stay on until ${beforePeriod(label(alightAt))}.`,
    lookFor: [alightAt],
    avoid: [],
    staffPhrase: {
      ko: `${alightAt.ko}역에서 내려야 해요. 몇 정거장 남았어요?`,
      en: `I need to get off at ${beforePeriod(alightAt.en)}. How many stops are left?`,
    },
    line,
    station,
    ...(destination ? { trainDestination: destination } : {}),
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

export function walkFacts(w: { distanceM: number; durationSec: number } | null): { walkMeters?: number; walkMinutes?: number } {
  return w ? { walkMeters: Math.round(w.distanceM), walkMinutes: Math.max(1, Math.round(w.durationSec / 60)) } : {};
}

export function venueWalkStep(
  venue: Venue,
  pathIndex: number,
  instructionEn: string,
  walk: { distanceM: number; durationSec: number } | null,
): StepDraft {
  return {
    kind: "walk",
    titleEn: `Walk to ${venueTitle(venue)}`,
    instructionEn,
    lookFor: [venue.name],
    avoid: [],
    staffPhrase: { ko: `${venue.name.ko}에 어떻게 가요?`, en: `How do I get to ${venue.name.en}?` },
    ...walkFacts(walk),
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
    titleEn: `You're at ${venueTitle(venue)}`,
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

type Leg = { kind: "subway"; idx: number[] } | { kind: "bus"; i: number } | { kind: "link_walk"; i: number };

function legsOf(segments: ParsedSegment[]): Leg[] {
  const legs: Leg[] = [];
  segments.forEach((seg, i) => {
    const last = legs.at(-1);
    if (seg.kind === "ride" || seg.kind === "transfer") {
      if (last?.kind === "subway") last.idx.push(i);
      else legs.push({ kind: "subway", idx: [i] });
    } else {
      legs.push({ kind: seg.kind, i });
    }
  });
  return legs;
}

const legStart = (leg: Leg): number => (leg.kind === "subway" ? leg.idx[0] : leg.i);

const roundMeters = (m: number) => Math.round(m / 10) * 10;
const minutes = (sec: number) => Math.max(1, Math.round(sec / 60));
const walkMinutesOf = (sec: number) => Math.max(1, Math.ceil(sec / 60));
const exitNumbersOf = (exitNo: string) =>
  exitNo
    .split(/[·,]/)
    .map((n) => n.trim())
    .filter((n) => n.length > 0);

const busStopAsk = (s: KoText): KoText => ({ ko: `${s.ko} 버스 정류장이 어디예요?`, en: `Where is the ${s.en} bus stop?` });
const entranceAsk = (s: KoText): KoText => ({ ko: `${s.ko}역 들어가는 입구가 어디예요?`, en: `Where is the entrance to ${s.en} Station?` });
const stationSign = (s: KoText): KoText => ({ ko: `${s.ko}역`, en: `${s.en} Station` });

function stopTitle(name: KoText): string {
  return name.en.replace(/\|/g, " · ");
}

function venueTitle(venue: Venue): string {
  return venue.name.en.replace(/\s*\([^)]*\)$/, "");
}

function busTitle(buses: { name: string }[]): string {
  return busList(buses).replace(/\(심야\)/g, " (Night)");
}

function busList(buses: { name: string }[]): string {
  const nums = buses.map((b) => b.name);
  return nums.length === 1 ? nums[0] : `${nums.slice(0, -1).join(", ")} or ${nums.at(-1)}`;
}

function busBoardInstruction(count: number): string {
  if (count === 1) return "Get on the bus and tap your card.";
  if (count === 2) return "Either bus works. Get on whichever comes first and tap your card.";
  return "Any of these buses works. Get on whichever comes first and tap your card.";
}

export function buildRoute(input: BuildRouteInput): Route {
  const { origin, venue, transit, originWalk, arrivalWalk, now, providerName } = input;
  const names = namer(input.enNames);
  const stop = (name: string): KoText => ({ ko: name, en: lookup(input.enNames?.stations, normalizeName(name)) ?? name });
  const segs: ParsedSegment[] = transit.segments;
  const rides = segs.filter((s): s is ParsedRide => s.kind === "ride");
  const legs = legsOf(segs);
  if (legs.length === 0) throw new Error("buildRoute: transit has no segment");

  const pb = new PathBuilder();
  pb.append(originWalk ? originWalk.points : [origin.location]);
  const segRanges = segs.map((seg) => pb.append(seg.points));
  const arrival = pb.append(arrivalWalk ? arrivalWalk.points : [venue.location]);
  const lastIndex = pb.path.length - 1;

  const segStart = (i: number) => ({ anchor: segs[i].points[0], pathIndex: segRanges[i].start });
  const segEnd = (i: number) => ({ anchor: segs[i].points.at(-1)!, pathIndex: segRanges[i].end });
  const targetsFor = (seg: ParsedRide) => input.rideTargets?.[rides.indexOf(seg)] ?? null;
  const walkAbout = (w: { distanceM: number } | null) => (w ? `Walk about ${roundMeters(w.distanceM)} m to ` : "Walk to ");

  const boardingPlace = (leg: Leg): { name: KoText; ko: string; en: string } => {
    if (leg.kind === "bus") {
      const s = stop((segs[leg.i] as ParsedBus).stops[0]);
      return { name: s, ko: `${s.ko} 정류장`, en: `the ${s.en} bus stop` };
    }
    const st = names.station((segs[legStart(leg)] as ParsedRide).stops[0]);
    return { name: st, ko: `${st.ko}역`, en: `${st.en} Station` };
  };

  const drafts: Draft[] = [];
  let cardGiven = false;

  const firstLeg = legs[0];
  if (firstLeg.kind === "bus") {
    const bus = segs[firstLeg.i] as ParsedBus;
    const s = stop(bus.stops[0]);
    const start = segStart(firstLeg.i);
    drafts.push({
      kind: "walk",
      titleEn: `Walk to ${stopTitle(s)} stop`,
      instructionEn: `${walkAbout(originWalk)}the ${s.en} bus stop.`,
      lookFor: [s],
      avoid: [],
      staffPhrase: busStopAsk(s),
      station: s,
      ...walkFacts(originWalk),
      anchor: start.anchor,
      pathIndex: start.pathIndex,
      advance: "geofence",
      radiusM: 30,
      dataGaps: [],
    });
  } else if (firstLeg.kind === "subway") {
    const firstRide = segs[firstLeg.idx[0]] as ParsedRide;
    const { anchor: a0, pathIndex: p0 } = segStart(firstLeg.idx[0]);
    const line0 = names.line(firstRide.lineName);
    const st0 = names.station(firstRide.stops[0]);
    const exit0 = originWalk?.exitNo ?? null;
    drafts.push({
      kind: "walk",
      titleEn: exit0 ? `Walk to Exit ${exit0}` : `Walk to ${st0.en} Station`,
      instructionEn: exit0
        ? `${walkAbout(originWalk)}Exit ${exit0} of ${st0.en} Station (${line0.name.en}).`
        : `${walkAbout(originWalk)}${st0.en} Station (${line0.name.en}).`,
      lookFor: exit0 ? [stationSign(st0), exitSign(exit0)] : [stationSign(st0)],
      avoid: [],
      staffPhrase: exit0
        ? { ko: `${st0.ko}역 ${exit0}번 출구가 어디예요?`, en: `Where is Exit ${exit0} of ${st0.en} Station?` }
        : entranceAsk(st0),
      station: st0,
      ...(exit0 ? { exitNo: exit0 } : {}),
      ...walkFacts(originWalk),
      anchor: a0,
      pathIndex: p0,
      advance: "geofence",
      radiusM: 30,
      dataGaps: exit0 ? [] : ["exitNo"],
    });
  }

  const subwaySteps = (idx: number[], exitIn: string | null, after: Leg[]): Draft[] => {
    const nextLeg = after[0];
    const out: Draft[] = [];
    const firstIdx = idx[0];
    const firstRide = segs[firstIdx] as ParsedRide;
    const { anchor: a0, pathIndex: p0 } = segStart(firstIdx);
    const line0 = names.line(firstRide.lineName);
    const st0 = names.station(firstRide.stops[0]);

    out.push({
      kind: "station_entrance",
      titleEn: exitIn ? `Go down at Exit ${exitIn}` : `Go down into ${st0.en} Station`,
      instructionEn: `Take the stairs or elevator down into ${st0.en} Station.`,
      lookFor: [{ ko: `${st0.ko}역 ${line0.name.ko}`, en: `${st0.en} Station, ${line0.name.en}` }],
      avoid: [],
      staffPhrase: exitIn ? { ko: `${line0.name.ko} 타는 곳이 어디예요?`, en: `Where do I take ${line0.name.en}?` } : entranceAsk(st0),
      station: st0,
      ...(exitIn ? { exitNo: exitIn } : {}),
      anchor: a0,
      pathIndex: p0,
      advance: "manual",
      dataGaps: exitIn ? [] : ["exitNo"],
    });

    if (!cardGiven) {
      cardGiven = true;
      out.push({
        kind: "transit_card",
        titleEn: "Get your card ready",
        instructionEn:
          "Tap your card at the gate. No card? A single-journey ticket works on the subway only. See How to pay.",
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
    }

    const firstTargets = targetsFor(firstRide);
    const firstRideSteps = rideSteps(firstRide, a0, p0, segEnd(firstIdx), names, firstTargets);
    const linesAtGate = firstTargets?.linesAtBoarding;
    const aim0 = firstRideSteps[1].trainDestination ?? firstRideSteps[0].toward;
    out.push({
      kind: "fare_gate",
      titleEn: "Tap in at the gate",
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
      check: {
        kind: "line",
        line: line0,
        atStation: st0,
        follow: [line0.name],
        avoid: linesAtGate ? linesAtGate.filter((l) => l.ko !== line0.name.ko) : [],
        evidenceEn:
          `Your route boards ${line0.name.en} at ${beforePeriod(label(st0))}.` +
          (linesAtGate ? ` Seoul Open Data lists ${linesAtGate.map(label).join(", ")} at this station.` : ""),
      },
    });
    out.push(...firstRideSteps);

    for (const i of idx.slice(1)) {
      const seg = segs[i];
      if (seg.kind === "ride") {
        const start = segStart(i);
        out.push(...rideSteps(seg, start.anchor, start.pathIndex, segEnd(i), names, targetsFor(seg)));
        continue;
      }
      if (seg.kind !== "transfer") continue;
      const nextIdx = idx.find((k) => k > i && segs[k].kind === "ride");
      if (nextIdx === undefined) continue;
      const nextRide = segs[nextIdx] as ParsedRide;
      const prevIdx = [...idx].reverse().find((k) => k < i && segs[k].kind === "ride");
      const line = names.line(nextRide.lineName);
      const fromLine = prevIdx === undefined ? undefined : names.line((segs[prevIdx] as ParsedRide).lineName);
      const at = names.station(seg.station);
      const start = segStart(nextIdx);
      const nextTargets = targetsFor(nextRide);
      const [nextPlatform, nextBoard] = rideSteps(nextRide, start.anchor, start.pathIndex, segEnd(nextIdx), names, nextTargets);
      const nextToward = nextPlatform.toward;
      const nextDestination = nextBoard.trainDestination;
      const walkMeters = Math.round(seg.distanceM);
      const walkMinutes = walkMinutesOf(seg.durationSec);
      const thenTake = nextToward
        ? ` Then take ${line.name.en} toward ${label(nextToward)}${nextDestination ? ` (${label(nextDestination)} trains)` : ""}.`
        : "";
      const stationLines = nextTargets?.linesAtBoarding;
      const avoidLines = stationLines
        ? stationLines.filter((l) => l.ko !== line.name.ko)
        : fromLine
          ? [fromLine.name]
          : [];
      out.push({
        kind: "transfer",
        titleEn: `Transfer to ${line.name.en}`,
        instructionEn:
          `Get off at ${label(at)} and follow the ${line.name.en} signs, about ${walkMinutes} min (${roundMeters(seg.distanceM)} m) on foot.` +
          thenTake,
        lookFor: [{ ko: `${line.name.ko} 갈아타는 곳`, en: `Transfer to ${line.name.en}` }],
        avoid: [],
        staffPhrase: { ko: `${line.name.ko} 갈아타는 곳이 어디예요?`, en: `Where do I transfer to ${line.name.en}?` },
        line,
        ...(fromLine ? { fromLine } : {}),
        station: at,
        ...(nextToward ? { toward: nextToward } : {}),
        ...(nextDestination ? { trainDestination: nextDestination } : {}),
        alightAt: at,
        walkMeters,
        walkMinutes,
        anchor: start.anchor,
        pathIndex: start.pathIndex,
        advance: "manual",
        dataGaps: [],
        check: {
          kind: "transfer",
          line,
          atStation: at,
          follow: [line.name],
          avoid: avoidLines,
          evidenceEn:
            `Your route changes to ${line.name.en} at ${beforePeriod(label(at))}.` +
            (stationLines ? ` Seoul Open Data lists ${stationLines.map(label).join(", ")} at this station.` : ""),
        },
      });
    }

    const lastIdx = [...idx].reverse().find((k) => segs[k].kind === "ride")!;
    const lastRide = segs[lastIdx] as ParsedRide;
    const lastStop = lastRide.stops[lastRide.stops.length - 1];
    const stEnd = names.station(lastStop);
    const final = nextLeg === undefined;
    const access = final ? findAccess(venue, lastStop) : undefined;
    const exitNo = final ? (access?.exitNo ?? arrivalWalk?.exitNo ?? null) : null;
    const exitEvidence = access?.exitNo
      ? `${venue.name.en} venue data recommends Exit ${exitNo} at ${beforePeriod(label(stEnd))}.`
      : `Kakao walking directions leave ${label(stEnd)} by Exit ${exitNo}.`;
    const target = final
      ? { ko: venue.name.ko, en: venue.name.en }
      : boardingPlace(after.find((l) => l.kind !== "link_walk") ?? nextLeg);
    out.push({
      kind: "exit",
      titleEn: exitNo ? `Take Exit ${exitNo}` : "Leave the station",
      instructionEn: exitNo
        ? `Tap your card at the gate again and follow signs to Exit ${exitNo}.`
        : "Tap your card at the gate again and follow signs for the way out.",
      lookFor: exitNo ? [{ ko: "나가는 곳", en: "Way out" }, exitSign(exitNo)] : [{ ko: "나가는 곳", en: "Way out" }],
      avoid: [],
      staffPhrase: exitNo
        ? { ko: `${exitNo}번 출구가 어디예요?`, en: `Where is Exit ${exitNo}?` }
        : {
            ko: `${stEnd.ko}역에서 ${target.ko} 가려면 몇 번 출구로 나가요?`,
            en: `Which exit of ${stEnd.en} Station do I take for ${target.en}?`,
          },
      station: stEnd,
      ...(exitNo ? { exitNo } : {}),
      anchor: access?.exitLocation ?? segEnd(lastIdx).anchor,
      pathIndex: final ? arrival.start : segStart(legStart(nextLeg)).pathIndex,
      advance: "geofence",
      radiusM: 40,
      dataGaps: exitNo ? [] : ["exitNo"],
      ...(exitNo
        ? {
            check: {
              kind: "exit" as const,
              line: names.line(lastRide.lineName),
              atStation: stEnd,
              follow: exitNumbersOf(exitNo).map(exitSign),
              avoid: [],
              evidenceEn: exitEvidence,
            },
          }
        : {}),
    });
    return out;
  };

  const busSteps = (i: number): Draft[] => {
    const bus = segs[i] as ParsedBus;
    const from = stop(bus.stops[0]);
    const to = stop(bus.stops[bus.stops.length - 1]);
    const stopsTotal = bus.stops.length - 1;
    const start = segStart(i);
    const end = segEnd(i);
    const common = { avoid: [], station: from, alightAt: to, stopsTotal, dataGaps: [] };
    const out: Draft[] = [
      {
        kind: "bus_stop",
        titleEn: `Go to ${stopTitle(from)} stop`,
        instructionEn: `Wait at the stop named ${beforePeriod(label(from))}.`,
        lookFor: [from],
        staffPhrase: busStopAsk(from),
        anchor: start.anchor,
        pathIndex: start.pathIndex,
        advance: "geofence",
        radiusM: 30,
        ...common,
        check: {
          kind: "bus_stop",
          atStation: from,
          follow: bus.buses.map((b) => ({ ko: b.name, en: b.name })),
          avoid: [],
          evidenceEn: `Kakao directions board bus ${busList(bus.buses)} at ${beforePeriod(label(from))}.`,
        },
      },
    ];
    if (!cardGiven) {
      cardGiven = true;
      out.push({
        kind: "transit_card",
        titleEn: "Get your card ready",
        instructionEn:
          "Tap your card at the front door when you get on. Many buses do not take cash. Single-journey tickets are for the subway only. See How to pay.",
        lookFor: [{ ko: "교통카드", en: "Transit card" }],
        avoid: [],
        staffPhrase: { ko: "교통카드는 어디서 사거나 충전해요?", en: "Where can I buy or top up a transit card?" },
        station: from,
        anchor: start.anchor,
        pathIndex: start.pathIndex,
        advance: "manual",
        dataGaps: [],
      });
    }
    out.push(
      {
        kind: "bus_board",
        titleEn: `Take bus ${busTitle(bus.buses)}`,
        instructionEn: busBoardInstruction(bus.buses.length),
        lookFor: bus.buses.map((b) => ({ ko: b.name, en: b.name })),
        staffPhrase: { ko: `이 버스 ${to.ko} 가요?`, en: `Does this bus go to ${to.en}?` },
        buses: bus.buses,
        anchor: start.anchor,
        pathIndex: start.pathIndex,
        advance: "manual",
        ...common,
      },
      {
        kind: "bus_ride",
        titleEn: `Ride ${stopsTotal} ${stopsTotal === 1 ? "stop" : "stops"} to ${stopTitle(to)}`,
        instructionEn: `Stay on for ${stopsTotal} ${stopsTotal === 1 ? "stop" : "stops"} and get off at ${beforePeriod(label(to))}. Tap your card again when you get off.`,
        lookFor: [to],
        staffPhrase: { ko: `${to.ko}에서 내려요. 알려 주세요.`, en: `I get off at ${beforePeriod(to.en)}. Please tell me when.` },
        buses: bus.buses,
        anchor: end.anchor,
        pathIndex: end.pathIndex,
        advance: "geofence",
        radiusM: 30,
        ...common,
      },
    );
    return out;
  };

  const linkWalkStep = (link: ParsedLinkWalk, nextLeg: Leg): Draft => {
    const place = boardingPlace(nextLeg);
    const start = segStart(legStart(nextLeg));
    const toBus = nextLeg.kind === "bus";
    return {
      kind: "walk",
      titleEn: toBus ? `Walk to ${stopTitle(place.name)} stop` : `Walk to ${place.name.en} Station`,
      instructionEn: `Walk about ${roundMeters(link.distanceM)} m (${minutes(link.durationSec)} min) to ${beforePeriod(place.en)}.`,
      lookFor: toBus ? [place.name] : [stationSign(place.name)],
      avoid: [],
      staffPhrase: toBus ? busStopAsk(place.name) : entranceAsk(place.name),
      station: place.name,
      ...walkFacts(link),
      anchor: start.anchor,
      pathIndex: start.pathIndex,
      advance: "geofence",
      radiusM: 30,
      dataGaps: [],
    };
  };

  legs.forEach((leg, k) => {
    const nextLeg = legs[k + 1];
    if (leg.kind === "subway") {
      drafts.push(...subwaySteps(leg.idx, k === 0 ? (originWalk?.exitNo ?? null) : null, legs.slice(k + 1)));
    } else if (leg.kind === "bus") {
      drafts.push(...busSteps(leg.i));
    } else if (nextLeg) {
      drafts.push(linkWalkStep(segs[leg.i] as ParsedLinkWalk, nextLeg));
    }
  });

  drafts.push(
    venueWalkStep(
      venue,
      lastIndex,
      arrivalWalk
        ? `Walk about ${minutes(arrivalWalk.durationSec)} minutes to ${venue.name.en}.`
        : `Walk to ${venue.name.en}.`,
      arrivalWalk,
    ),
  );
  drafts.push(arriveStep(venue, lastIndex));

  const steps: RouteStep[] = drafts.map(({ targets, check, ...d }, index) => {
    const id = `s${String(index).padStart(2, "0")}`;
    const step: RouteStep = { id, index, ...d };
    if (targets && targets.follow.length > 0 && (d.kind === "platform_direction" || d.kind === "board")) {
      step.signCheck = signCheck(id, d.kind, d.line!, d.station!, targets);
    }
    if (check) step.signCheck = { stepId: id, ...check };
    return step;
  });

  const lines: LineRef[] = [];
  for (const r of rides) {
    const l = names.line(r.lineName);
    if (!lines.some((x) => x.id === l.id)) lines.push(l);
  }
  const betweenMeters = segs.reduce(
    (sum, s) => sum + (s.kind === "transfer" || s.kind === "link_walk" ? s.distanceM : 0),
    0,
  );

  const mode = "mode" in transit ? transit.mode : "subway";
  const id = "index" in transit ? `route-${venue.id}-r${transit.index}-${now}` : `route-${venue.id}-${mode}-${now}`;

  return {
    id,
    venueId: venue.id,
    origin,
    createdAt: now,
    summary: {
      totalMinutes: Math.round(transit.totalSec / 60),
      transfers: transit.transfers,
      walkMeters: (originWalk?.distanceM ?? 0) + betweenMeters + (arrivalWalk?.distanceM ?? 0),
      lines,
      mode,
      ...(transit.fare ? { fareWon: transit.fare } : {}),
    },
    path: pb.path,
    steps,
    provider: { name: providerName, fetchedAt: now },
  };
}
