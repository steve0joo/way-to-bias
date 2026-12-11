import { KakaoError } from "@/lib/directions/client";
import { apiErrorResponse, type ApiErrorCode } from "@/lib/http/apiError";
import { LlmError } from "@/lib/llm/claude";
import type { KoText } from "@/types/contracts";

const UPSTREAM_MESSAGE_EN = {
  RATE_LIMITED: "Service is busy. Try again in a minute.",
  UPSTREAM_TIMEOUT: "This is taking too long. Try again.",
  UPSTREAM_ERROR: "Something went wrong. Try again.",
  INTERNAL: "Something went wrong on our side.",
} satisfies Partial<Record<ApiErrorCode, string>>;

export function upstreamApiError(err: unknown, staffPhrase?: KoText): Response {
  if (err instanceof KakaoError || err instanceof LlmError) {
    return apiErrorResponse(err.code, UPSTREAM_MESSAGE_EN[err.code], { staffPhrase, retryable: err.retryable });
  }
  return apiErrorResponse("INTERNAL", UPSTREAM_MESSAGE_EN.INTERNAL, { staffPhrase, retryable: false });
}
