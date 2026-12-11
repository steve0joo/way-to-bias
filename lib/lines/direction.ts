import seoul from "@/data/lines/seoul.json";
import { normalizeName, stripParens } from "@/lib/sign/normalize";
import type { KoText, LineRef } from "@/types/contracts";

export type DirectionTargets = {
  line: LineRef | null;     // 데이터에 그 노선이 없으면 null
  follow: KoText[];         // 사진에서 이 이름이 보이면 맞는 쪽
  avoid: KoText[];          // 사진에서 이 이름이 보이면 아닌 쪽
  toward: KoText | null;    // 진행 방향의 다음 역. 모르면 null
  evidenceEn: string;       // 노선 데이터 근거 한두 문장
  dataGaps: string[];       // 근거가 없어 못 채운 것. 예: ["trainDestination"]
};

type Run = {
  id: string;
  stations: string[];
  startTerminals: string[];
  endTerminals: string[];
};

type Line = { id: string; name: KoText; color: string; runs: Run[] };

const LINES: Line[] = seoul.lines;
const STATION_EN = new Map(Object.entries(seoul.stationEn as Record<string, string>).map(([ko, en]) => [normalizeName(ko), en]));

/** 진행 방향: 1이면 stations의 끝 쪽(endTerminals), -1이면 시작 쪽(startTerminals) */
type Dir = 1 | -1;

function findLine(lineName: string): Line | undefined {
  return LINES.find((l) => l.name.ko === lineName.trim());
}

function indexOf(run: Run, name: string): number {
  const key = normalizeName(name);
  return run.stations.findIndex((s) => normalizeName(s) === key);
}

function terminals(run: Run, dir: Dir): string[] {
  return dir === 1 ? run.endTerminals : run.startTerminals;
}

/** 카카오 노선 이름("5호선")으로 노선 정보를 찾는다. 없으면 null */
export function lineRef(lineName: string): LineRef | null {
  const line = findLine(lineName);
  return line ? { id: line.id, name: line.name, color: line.color } : null;
}

/** 역 이름을 화면용 KoText로. 괄호 부기를 떼고, 영문 표기가 데이터에 없으면 en에 ko를 그대로 넣는다 */
export function stationText(name: string): KoText {
  const ko = stripParens(name);
  return { ko, en: STATION_EN.get(normalizeName(ko)) ?? ko };
}

function label(name: string): string {
  const t = stationText(name);
  return t.en === t.ko ? t.ko : `${t.ko} ${t.en}`;
}

function texts(names: string[]): KoText[] {
  const seen = new Set<string>();
  const out: KoText[] = [];
  for (const n of names) {
    const key = normalizeName(n);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(stationText(n));
  }
  return out;
}

type Analysis = {
  line: Line;
  from: string;
  to: string;
  main: Run;                                  // from과 to를 모두 지나는 첫 run
  mainDir: Dir;
  reaching: { run: Run; dir: Dir }[];         // from과 to를 모두 지나는 run
  passing: { run: Run; dir: Dir }[];          // from은 지나지만 to는 지나지 않는 run (같은 방향이 정해진 것만)
  reverse: { run: Run; dir: Dir }[];          // from을 지나는 모든 run의 반대 방향
  next: string | null;
  prev: string | null;
};

function analyze(lineName: string, from: string, to: string): Analysis | null {
  const line = findLine(lineName);
  if (!line) return null;
  const reaching: Analysis["reaching"] = [];
  for (const run of line.runs) {
    const i = indexOf(run, from);
    const j = indexOf(run, to);
    if (i >= 0 && j >= 0 && i !== j) reaching.push({ run, dir: j > i ? 1 : -1 });
  }
  if (reaching.length === 0) return null;

  const { run: main, dir: mainDir } = reaching[0];
  const i = indexOf(main, from);
  const next = main.stations[i + mainDir] ?? null;
  const prev = main.stations[i - mainDir] ?? null;

  const passing: Analysis["passing"] = [];
  const reverse: Analysis["reverse"] = reaching.map(({ run, dir }) => ({ run, dir: (-dir) as Dir }));
  for (const run of line.runs) {
    if (reaching.some((r) => r.run === run)) continue;
    const k = indexOf(run, from);
    if (k < 0) continue;
    const dir = directionIn(run, k, next, prev);
    if (dir === null) continue;
    passing.push({ run, dir });
    reverse.push({ run, dir: (-dir) as Dir });
  }
  return { line, from, to, main, mainDir, reaching, passing, reverse, next, prev };
}

/** 다른 run에서 같은 진행 방향을 찾는다. 다음 역이 이웃이면 그쪽, 아니면 지나온 역의 반대쪽 */
function directionIn(run: Run, k: number, next: string | null, prev: string | null): Dir | null {
  const at = (n: number) => (run.stations[n] !== undefined ? normalizeName(run.stations[n]) : null);
  if (next) {
    const key = normalizeName(next);
    if (at(k + 1) === key) return 1;
    if (at(k - 1) === key) return -1;
  }
  if (prev) {
    const key = normalizeName(prev);
    if (at(k - 1) === key) return 1;
    if (at(k + 1) === key) return -1;
  }
  return null;
}

/** 행선지 T가 run 안에 있고 to에 닿기 전에 끝나면 true */
function endsBefore(run: Run, dir: Dir, terminal: string, to: string): boolean {
  const t = indexOf(run, terminal);
  if (t < 0) return false;
  const j = indexOf(run, to);
  return dir === 1 ? t < j : t > j;
}

/** 두 run이 from에서 진행 방향으로 함께 지나는 마지막 역 */
function splitAfter(a: Analysis, other: { run: Run; dir: Dir }): string | null {
  let i = indexOf(a.main, a.from);
  let k = indexOf(other.run, a.from);
  let last: string | null = null;
  while (
    a.main.stations[i] !== undefined &&
    other.run.stations[k] !== undefined &&
    normalizeName(a.main.stations[i]) === normalizeName(other.run.stations[k])
  ) {
    last = a.main.stations[i];
    i += a.mainDir;
    k += other.dir;
  }
  return last;
}

function fallback(lineName: string, nextStop?: string): DirectionTargets {
  const line = lineRef(lineName);
  const lineLabel = line?.name.en ?? lineName;
  return {
    line,
    follow: nextStop ? [stationText(nextStop)] : [],
    avoid: [],
    toward: nextStop ? stationText(nextStop) : null,
    evidenceEn: nextStop
      ? `No train destination data for ${lineLabel}. Next stop: ${label(nextStop)}.`
      : `No train destination data for ${lineLabel}.`,
    dataGaps: ["trainDestination"],
  };
}

/** 탑승 단계 기준: 내릴 역(to)까지 가는 행선지가 follow */
export function branchTargets(lineName: string, from: string, to: string, nextStop?: string): DirectionTargets {
  const a = analyze(lineName, from, to);
  if (!a) return fallback(lineName, nextStop);

  const follow: string[] = [];
  const sameAvoid: string[] = [];
  for (const { run, dir } of a.reaching) {
    for (const t of terminals(run, dir)) {
      (endsBefore(run, dir, t, to) ? sameAvoid : follow).push(t);
    }
  }
  const followKeys = new Set(follow.map(normalizeName));
  for (const { run, dir } of a.passing) {
    for (const t of terminals(run, dir)) if (!followKeys.has(normalizeName(t))) sameAvoid.push(t);
  }
  const reverseAvoid = a.reverse.flatMap(({ run, dir }) => terminals(run, dir));
  const avoid = [...sameAvoid, ...reverseAvoid].filter((t) => !followKeys.has(normalizeName(t)));

  const followTexts = texts(follow);
  const lineEn = a.line.name.en;
  const split = a.passing.length > 0 ? splitAfter(a, a.passing[0]) : null;
  const bound = followTexts.map((t) => t.ko).join(" or ");
  let evidenceEn: string;
  if (split) {
    const branch = terminals(a.main, a.mainDir)[0];
    evidenceEn =
      `${lineEn} splits after ${label(split)}. ${label(to)} is on the ${label(branch)} branch, ` +
      `so only trains bound for ${bound} stop there.`;
  } else {
    evidenceEn =
      `${lineEn} from ${label(from)} to ${label(to)}: next stop ${a.next ? label(a.next) : "unknown"}. ` +
      `Trains bound for ${followTexts.map((t) => label(t.ko)).join(" or ")} stop at ${label(to)}.`;
  }

  return {
    line: lineRef(lineName),
    follow: followTexts,
    avoid: texts(avoid),
    toward: a.next ? stationText(a.next) : null,
    evidenceEn,
    dataGaps: [],
  };
}

/** 승강장 단계 기준: 같은 승강장(진행 방향)을 쓰는 행선지가 모두 follow */
export function platformTargets(lineName: string, from: string, to: string, nextStop?: string): DirectionTargets {
  const a = analyze(lineName, from, to);
  if (!a) return fallback(lineName, nextStop);

  const forward = [...a.reaching, ...a.passing].flatMap(({ run, dir }) => terminals(run, dir));
  const follow = a.next ? [...forward, a.next] : forward;
  const reverseTerminals = a.reverse.flatMap(({ run, dir }) => terminals(run, dir));
  const avoid = a.prev ? [...reverseTerminals, a.prev] : reverseTerminals;

  const forwardTexts = texts(forward);
  const lineEn = a.line.name.en;
  const both = forwardTexts.length > 1 ? " both" : "";
  const evidenceEn =
    `${lineEn} from ${label(from)} toward ${label(to)}: next stop ${a.next ? label(a.next) : "unknown"}. ` +
    `Trains to ${forwardTexts.map((t) => label(t.ko)).join(" and ")}${both} use this platform.`;

  return {
    line: lineRef(lineName),
    follow: texts(follow),
    avoid: texts(avoid),
    toward: a.next ? stationText(a.next) : null,
    evidenceEn,
    dataGaps: [],
  };
}
