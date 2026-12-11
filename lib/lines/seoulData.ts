import { normalizeName, stripParens } from "@/lib/sign/normalize";
import type { KoText } from "@/types/contracts";
import type { WeekTag } from "./client";
import { lineRef } from "./direction";

export type StationRow = { cd: string; name: string; nameEn: string; lineNum: string };
export type TimetableRow = {
  trainNo: string;
  arriveSec: number;
  departSec: number;
  destination: string;
  express: boolean;
  terminates: boolean;
};

type RawRow = Record<string, unknown>;

const RESULT_OK = "INFO-000";
const RESULT_NO_DATA = "INFO-200";
const CLOCK = /^(\d{2,}):([0-5]\d):([0-5]\d)$/;
const NO_TIME = "00:00:00";
const SEOUL_OFFSET_MS = 9 * 60 * 60 * 1000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function resultCode(container: Record<string, unknown>): unknown {
  return isRecord(container.RESULT) ? container.RESULT.CODE : undefined;
}

function readRows(raw: unknown, service: string): RawRow[] | null {
  if (!isRecord(raw)) return null;
  if (resultCode(raw) === RESULT_NO_DATA) return [];

  const body = raw[service];
  if (!isRecord(body)) return null;
  const code = resultCode(body);
  if (code === RESULT_NO_DATA) return [];
  if (code !== RESULT_OK || !Array.isArray(body.row)) return null;
  return body.row.filter(isRecord);
}

function strings<K extends string>(row: RawRow, keys: readonly K[]): Record<K, string> | null {
  const out = {} as Record<K, string>;
  for (const key of keys) {
    const value = row[key];
    if (typeof value !== "string") return null;
    out[key] = value;
  }
  return out;
}

function clockToSec(text: string): number | null {
  const match = CLOCK.exec(text);
  if (!match) return null;
  return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]);
}

const STATION_FIELDS = ["STATION_CD", "STATION_NM", "STATION_NM_ENG", "LINE_NUM"] as const;

export function parseStationList(raw: unknown): StationRow[] | null {
  const rows = readRows(raw, "SearchSTNBySubwayLineInfo");
  if (rows === null) return null;
  return rows.flatMap((row) => {
    const f = strings(row, STATION_FIELDS);
    if (!f) return [];
    return [{ cd: f.STATION_CD, name: f.STATION_NM, nameEn: f.STATION_NM_ENG, lineNum: f.LINE_NUM }];
  });
}

const TIMETABLE_FIELDS = ["TRAIN_NO", "ARRIVETIME", "LEFTTIME", "SUBWAYENAME", "EXPRESS_YN"] as const;

export function parseTimetable(raw: unknown): TimetableRow[] | null {
  const rows = readRows(raw, "SearchSTNTimeTableByIDService");
  if (rows === null) return null;
  return rows.flatMap((row) => {
    const f = strings(row, TIMETABLE_FIELDS);
    if (!f) return [];
    const arriveSec = clockToSec(f.ARRIVETIME);
    const departSec = clockToSec(f.LEFTTIME);
    if (arriveSec === null || departSec === null) return [];
    return [
      {
        trainNo: f.TRAIN_NO,
        arriveSec,
        departSec,
        destination: stripParens(f.SUBWAYENAME),
        express: f.EXPRESS_YN !== "G" && f.EXPRESS_YN !== "",
        terminates: f.LEFTTIME === NO_TIME && f.ARRIVETIME !== NO_TIME,
      },
    ];
  });
}

function seoulLineNum(kakaoLineName: string): string | null {
  const match = /^(\d+)호선$/.exec(kakaoLineName.trim());
  return match ? `${match[1].padStart(2, "0")}호선` : null;
}

export function findStationCd(stations: StationRow[], lineName: string, stationName: string): string | null {
  const lineNum = seoulLineNum(lineName);
  if (lineNum === null) return null;
  const key = normalizeName(stationName);
  const found = stations.find((s) => s.lineNum === lineNum && normalizeName(s.name) === key);
  return found ? found.cd : null;
}

const SEOUL_LINE_NUM = /^0([1-9])호선$/;

function lineText(lineNum: string): KoText {
  const match = SEOUL_LINE_NUM.exec(lineNum);
  const known = match ? lineRef(`${match[1]}호선`) : null;
  return known ? known.name : { ko: lineNum, en: lineNum };
}

export function linesAtStation(stations: StationRow[], stationName: string): KoText[] {
  const key = normalizeName(stationName);
  const seen = new Set<string>();
  const lines: KoText[] = [];
  for (const s of stations) {
    if (normalizeName(s.name) !== key || seen.has(s.lineNum)) continue;
    seen.add(s.lineNum);
    lines.push(lineText(s.lineNum));
  }
  return lines;
}

export function stationEnMap(stations: StationRow[]): Record<string, string> {
  const map: Record<string, string> = {};
  for (const s of stations) {
    const en = s.nameEn.trim();
    if (en !== "") map[normalizeName(s.name)] = en;
  }
  return map;
}

export function weekTagFor(nowIso: string): WeekTag {
  const seoulDay = new Date(new Date(nowIso).getTime() + SEOUL_OFFSET_MS).getUTCDay();
  if (seoulDay === 6) return "2";
  if (seoulDay === 0) return "3";
  return "1";
}
