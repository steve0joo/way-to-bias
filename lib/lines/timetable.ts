import { normalizeName } from "@/lib/sign/normalize";
import type { KoText, LineRef } from "@/types/contracts";
import type { InoutTag } from "./client";
import type { DirectionTargets } from "./direction";
import type { TimetableRow } from "./seoulData";

export type TimetableSides = {
  board: Record<InoutTag, TimetableRow[]>;
  alight: Record<InoutTag, TimetableRow[]>;
};

export type TimetableDestinations = {
  tag: InoutTag;
  reaching: string[];
  sameDirection: string[];
  reverse: string[];
};

type Reach = { tag: InoutTag; trains: TimetableRow[]; medianSec: number };

const TAGS: readonly InoutTag[] = ["1", "2"];
const SOURCE = "Seoul Open Data timetable";

function otherTag(tag: InoutTag): InoutTag {
  return tag === "1" ? "2" : "1";
}

function uniqueNames(names: string[]): string[] {
  const seen = new Set<string>();
  return names.filter((name) => {
    const key = normalizeName(name);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function byFrequency(names: string[]): string[] {
  const counts = new Map<string, number>();
  for (const name of names) {
    const key = normalizeName(name);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const unique = uniqueNames(names);
  return unique
    .map((name, order) => ({ name, order, count: counts.get(normalizeName(name)) ?? 0 }))
    .sort((a, b) => b.count - a.count || a.order - b.order)
    .map((entry) => entry.name);
}

function departing(rows: TimetableRow[]): TimetableRow[] {
  return rows.filter((r) => !r.terminates);
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function reachIn(sides: TimetableSides, tag: InoutTag, expressOnly: boolean): Reach | null {
  const arrivals = new Map(sides.alight[tag].map((r) => [r.trainNo, r.arriveSec]));
  const trains: TimetableRow[] = [];
  const durations: number[] = [];
  for (const r of departing(sides.board[tag])) {
    if (expressOnly && !r.express) continue;
    const arriveSec = arrivals.get(r.trainNo);
    if (arriveSec === undefined || r.departSec >= arriveSec) continue;
    trains.push(r);
    durations.push(arriveSec - r.departSec);
  }
  return trains.length === 0 ? null : { tag, trains, medianSec: median(durations) };
}

export function destinationsFromTimetables(
  sides: TimetableSides,
  options?: { expressOnly?: boolean },
): TimetableDestinations | null {
  const expressOnly = options?.expressOnly ?? false;
  const reaches = TAGS.map((tag) => reachIn(sides, tag, expressOnly)).filter((r): r is Reach => r !== null);
  if (reaches.length === 0) return null;
  const chosen = reaches.reduce((best, r) => (r.medianSec < best.medianSec ? r : best));

  return {
    tag: chosen.tag,
    reaching: byFrequency(chosen.trains.map((r) => r.destination)),
    sameDirection: byFrequency(departing(sides.board[chosen.tag]).map((r) => r.destination)),
    reverse: byFrequency(departing(sides.board[otherTag(chosen.tag)]).map((r) => r.destination)),
  };
}

function without(names: string[], excluded: string[]): string[] {
  const keys = new Set(excluded.map(normalizeName));
  return names.filter((name) => !keys.has(normalizeName(name)));
}

function label(t: KoText): string {
  return t.en === t.ko ? t.ko : `${t.ko} ${t.en}`;
}

export function targetsFromTimetable(input: {
  line: LineRef | null;
  from: KoText;
  to: KoText;
  next: KoText | null;
  destinations: TimetableDestinations;
  text: (ko: string) => KoText;
}): { branch: DirectionTargets; platform: DirectionTargets } {
  const { line, from, to, next, destinations, text } = input;
  const { reaching, sameDirection, reverse } = destinations;

  const branchFollow = uniqueNames(reaching);
  const branchAvoid = uniqueNames([...without(sameDirection, reaching), ...without(reverse, reaching)]);

  const platformFollowNames = uniqueNames(sameDirection);
  const platformFollow = platformFollowNames.map(text);
  if (next && !platformFollowNames.some((n) => normalizeName(n) === normalizeName(next.ko))) {
    platformFollow.push(next);
  }
  const platformAvoid = uniqueNames(without(reverse, platformFollow.map((t) => t.ko)));

  const bound = branchFollow.map((n) => label(text(n))).join(" or ");
  const leaving = platformFollowNames.map((n) => label(text(n))).join(" and ");

  return {
    branch: {
      line,
      follow: branchFollow.map(text),
      avoid: branchAvoid.map(text),
      toward: next,
      evidenceEn: `${SOURCE}: trains bound for ${bound} stop at both ${label(from)} and ${label(to)}.`,
      dataGaps: [],
    },
    platform: {
      line,
      follow: platformFollow,
      avoid: platformAvoid.map(text),
      toward: next,
      evidenceEn: `${SOURCE}: trains to ${leaving} leave ${label(from)} on this side.`,
      dataGaps: [],
    },
  };
}
