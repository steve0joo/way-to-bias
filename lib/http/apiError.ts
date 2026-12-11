import type { ApiError, KoText } from "@/types/contracts";

export type ApiErrorCode = ApiError["error"]["code"];

export const API_ERROR_STATUS: Record<ApiErrorCode, number> = {
  BAD_INPUT: 400,
  NOT_FOUND: 404,
  RATE_LIMITED: 429,
  INTERNAL: 500,
  UPSTREAM_ERROR: 502,
  UPSTREAM_TIMEOUT: 504,
};

const RETRYABLE_BY_DEFAULT: ReadonlySet<ApiErrorCode> = new Set(["UPSTREAM_TIMEOUT", "UPSTREAM_ERROR", "RATE_LIMITED"]);

export function apiErrorResponse(
  code: ApiErrorCode,
  messageEn: string,
  opts?: { staffPhrase?: KoText; retryable?: boolean },
): Response {
  const staffPhrase = opts?.staffPhrase;
  const retryable = opts?.retryable ?? RETRYABLE_BY_DEFAULT.has(code);
  const body: ApiError = { error: { code, messageEn, retryable, ...(staffPhrase && { staffPhrase }) } };
  return Response.json(body, { status: API_ERROR_STATUS[code] });
}
