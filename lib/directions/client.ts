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

/** restKey는 Route Handler가 서버 환경변수에서 읽어 넘긴다. fetch는 테스트에서 바꿔 끼운다. */
export type KakaoClientOptions = { restKey: string; fetch: typeof fetch };

const BASE_URL = "https://dapi.kakao.com";
const TIMEOUT_MS = 5000;
/** 카카오의 사용량 한도 초과 코드 */
const QUOTA_EXCEEDED = -10;

/** 카카오 REST GET 하나. 시간 제한과 오류 변환을 여기서만 한다. lib/places/client도 이 함수를 쓴다. */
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
    // 본문이 JSON이 아니면 undefined로 두고 아래에서 상태 코드로만 판단한다
    body = await response.json().catch(() => undefined);
  } catch {
    if (controller.signal.aborted) {
      throw new KakaoError("UPSTREAM_TIMEOUT", "Kakao request timed out", true);
    }
    throw new KakaoError("UPSTREAM_ERROR", "Kakao request failed", true);
  } finally {
    clearTimeout(timer);
  }

  // 카카오의 오류 본문은 키를 되돌려 보낼 수 있어 오류 문장에 넣지 않는다
  const errorCode = typeof body === "object" && body !== null && "code" in body ? body.code : undefined;
  if (status === 429 || errorCode === QUOTA_EXCEEDED) {
    throw new KakaoError("RATE_LIMITED", "Kakao rate limit reached", false);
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

/** 도보 경로. 응답은 parseWalk에 넘긴다. */
export function fetchWalk(from: LatLng, to: LatLng, options: KakaoClientOptions): Promise<unknown> {
  return kakaoGet("/v2/routing/walk", routeQuery(from, to), options);
}
