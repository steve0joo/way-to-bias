import { normalizeName, stripParens } from "@/lib/sign/normalize";

export type ArrivalToward = { destination: string; toward: string; updn: string };

const DESTINATION_MARK = "행 - ";
const TOWARD_MARK = "방면";

type ArrivalRow = { subwayId?: unknown; updnLine?: unknown; trainLineNm?: unknown };

function subwayIdFor(lineName: string): string | null {
  const match = /^([1-9])호선$/.exec(lineName.trim());
  return match ? `100${match[1]}` : null;
}

function readTrainLine(trainLineNm: string): { destination: string; toward: string } | null {
  const split = trainLineNm.indexOf(DESTINATION_MARK);
  if (split < 0) return null;
  const rest = trainLineNm.slice(split + DESTINATION_MARK.length);
  const towardEnd = rest.indexOf(TOWARD_MARK);
  if (towardEnd < 0) return null;
  const destination = stripParens(trainLineNm.slice(0, split));
  const toward = stripParens(rest.slice(0, towardEnd));
  if (destination === "" || toward === "") return null;
  return { destination, toward };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function parseArrivals(raw: unknown, lineName: string): ArrivalToward[] | null {
  const subwayId = subwayIdFor(lineName);
  if (subwayId === null || !isRecord(raw)) return null;
  const status = raw.errorMessage;
  if (!isRecord(status) || status.code !== "INFO-000") return null;
  if (!Array.isArray(raw.realtimeArrivalList)) return null;

  const result: ArrivalToward[] = [];
  for (const row of raw.realtimeArrivalList as ArrivalRow[]) {
    if (!isRecord(row) || row.subwayId !== subwayId || typeof row.trainLineNm !== "string") continue;
    const read = readTrainLine(row.trainLineNm);
    if (read === null) continue;
    result.push({ ...read, updn: typeof row.updnLine === "string" ? row.updnLine : "" });
  }
  return result;
}

export function confirmToward(arrivals: ArrivalToward[], nextStop: string): ArrivalToward | null {
  const key = normalizeName(nextStop);
  return arrivals.find((row) => normalizeName(row.toward) === key) ?? null;
}
