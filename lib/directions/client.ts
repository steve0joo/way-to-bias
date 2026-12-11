import type { LatLng } from "@/types/contracts";

export class KakaoError extends Error {
  constructor(
    public code: "UPSTREAM_TIMEOUT" | "UPSTREAM_ERROR" | "RATE_LIMITED",
    message: string,
    public retryable: boolean,
  ) {
    super(message);
    this.name = "KakaoError";
  }
}

export type KakaoClientOptions = { restKey: string; fetch: typeof fetch };

const BASE_URL = "https://dapi.kakao.com";
const TIMEOUT_MS = 5000;
const QUOTA_EXCEEDED = -10;

export async function kakaoGet(
  path: string,
  query: Record<string, string>,
  options: KakaoClientOptions,
): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let status: number;
  let body: unknown;
  try {
    const response = await options.fetch(`${BASE_URL}${path}?${new URLSearchParams(query)}`, {
      headers: { Authorization: `KakaoAK ${options.restKey}` },
      signal: controller.signal,
    });
    status = response.status;
    body = await response.json().catch(() => undefined);
  } catch {
    if (controller.signal.aborted) {
      throw new KakaoError("UPSTREAM_TIMEOUT", "Kakao request timed out", true);
    }
    throw new KakaoError("UPSTREAM_ERROR", "Kakao request failed", true);
  } finally {
    clearTimeout(timer);
  }

  const errorCode = typeof body === "object" && body !== null && "code" in body ? body.code : undefined;
  if (status === 429 || errorCode === QUOTA_EXCEEDED) {
    throw new KakaoError("RATE_LIMITED", "Kakao rate limit reached", true);
  }
  if (status < 200 || status >= 300) {
    throw new KakaoError("UPSTREAM_ERROR", `Kakao API error ${status}`, status >= 500);
  }
  if (body === undefined) {
    throw new KakaoError("UPSTREAM_ERROR", "Kakao response was not JSON", true);
  }
  return body;
}

function routeQuery(from: LatLng, to: LatLng): Record<string, string> {
  return { start_x: String(from.lng), start_y: String(from.lat), end_x: String(to.lng), end_y: String(to.lat) };
}

export type KakaoLang = "en";

export type KakaoLangOption = { lang?: KakaoLang };

export function withLang(query: Record<string, string>, lang: KakaoLang | undefined): Record<string, string> {
  return lang ? { ...query, lang } : query;
}

export function fetchTransit(
  from: LatLng,
  to: LatLng,
  options: KakaoClientOptions & KakaoLangOption,
): Promise<unknown> {
  const { lang, ...clientOptions } = options;
  return kakaoGet("/v2/routing/publictraffic", withLang(routeQuery(from, to), lang), clientOptions);
}

export function fetchWalk(from: LatLng, to: LatLng, options: KakaoClientOptions): Promise<unknown> {
  return kakaoGet("/v2/routing/walk", routeQuery(from, to), options);
}
