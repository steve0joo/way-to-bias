export class SeoulDataError extends Error {
  constructor(
    public code: "UPSTREAM_TIMEOUT" | "UPSTREAM_ERROR",
    message: string,
  ) {
    super(message);
    this.name = "SeoulDataError";
  }
}

export type SeoulClientOptions = { key: string; fetch: typeof fetch };
export type WeekTag = "1" | "2" | "3";
export type InoutTag = "1" | "2";

const OPEN_API_BASE = "http://openapi.seoul.go.kr:8088";
const REALTIME_API_BASE = "http://swopenapi.seoul.go.kr/api/subway";
const TIMEOUT_MS = 3000;
const NOT_JSON = Symbol("not-json");

async function seoulGet(url: string, fetchImpl: typeof fetch): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let ok: boolean;
  let body: unknown;
  try {
    const response = await fetchImpl(url, { signal: controller.signal });
    ok = response.ok;
    body = await response.json().catch(() => NOT_JSON);
  } catch {
    if (controller.signal.aborted) {
      throw new SeoulDataError("UPSTREAM_TIMEOUT", "Seoul open data request timed out");
    }
    throw new SeoulDataError("UPSTREAM_ERROR", "Seoul open data request failed");
  } finally {
    clearTimeout(timer);
  }

  if (!ok) {
    throw new SeoulDataError("UPSTREAM_ERROR", "Seoul open data API returned an error status");
  }
  if (body === NOT_JSON) {
    throw new SeoulDataError("UPSTREAM_ERROR", "Seoul open data response was not JSON");
  }
  return body;
}

export function fetchStationList(options: SeoulClientOptions): Promise<unknown> {
  return seoulGet(`${OPEN_API_BASE}/${options.key}/json/SearchSTNBySubwayLineInfo/1/1000/`, options.fetch);
}

export function fetchTimetable(
  stationCd: string,
  weekTag: WeekTag,
  inoutTag: InoutTag,
  options: SeoulClientOptions,
): Promise<unknown> {
  return seoulGet(
    `${OPEN_API_BASE}/${options.key}/json/SearchSTNTimeTableByIDService/1/1000/${stationCd}/${weekTag}/${inoutTag}/`,
    options.fetch,
  );
}

export function fetchArrivals(stationName: string, options: SeoulClientOptions): Promise<unknown> {
  return seoulGet(
    `${REALTIME_API_BASE}/${options.key}/json/realtimeStationArrival/0/20/${encodeURIComponent(stationName)}`,
    options.fetch,
  );
}
