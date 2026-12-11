import { describe, expect, it } from "vitest";
import { KakaoError } from "@/lib/directions/client";
import { LlmError } from "@/lib/llm/claude";
import { upstreamApiError } from "./upstreamError";

describe("upstreamApiError", () => {
  it("maps a KakaoError rate limit to 429 without leaking its message", async () => {
    const res = upstreamApiError(new KakaoError("RATE_LIMITED", "secret-in-message", false));
    expect(res.status).toBe(429);
    const text = await res.text();
    expect(text).not.toContain("secret-in-message");
    expect(JSON.parse(text)).toEqual({
      error: { code: "RATE_LIMITED", messageEn: "Service is busy. Try again in a minute.", retryable: false },
    });
  });

  it("maps an LlmError timeout to 504 and keeps retryable", async () => {
    const res = upstreamApiError(new LlmError("UPSTREAM_TIMEOUT", "slow", true));
    expect(res.status).toBe(504);
    const body = await res.json();
    expect(body.error).toMatchObject({
      code: "UPSTREAM_TIMEOUT",
      messageEn: "This is taking too long. Try again.",
      retryable: true,
    });
  });

  it("uses the error's own retryable for upstream errors", async () => {
    const body = await upstreamApiError(new KakaoError("UPSTREAM_ERROR", "Kakao API error 400", false)).json();
    expect(body.error).toEqual({ code: "UPSTREAM_ERROR", messageEn: "Something went wrong. Try again.", retryable: false });
  });

  it("maps any other value to 500 INTERNAL, not retryable", async () => {
    const res = upstreamApiError(new Error("x"));
    expect(res.status).toBe(500);
    const text = await res.text();
    expect(text).not.toContain('"x"');
    expect(JSON.parse(text).error).toEqual({
      code: "INTERNAL",
      messageEn: "Something went wrong on our side.",
      retryable: false,
    });
  });

  it("includes staffPhrase only when given", async () => {
    const staffPhrase = { ko: "도와주세요", en: "Please help me" };
    const withPhrase = await upstreamApiError(new KakaoError("UPSTREAM_ERROR", "e", true), staffPhrase).json();
    expect(withPhrase.error.staffPhrase).toEqual(staffPhrase);
    const without = await upstreamApiError(new KakaoError("UPSTREAM_ERROR", "e", true)).json();
    expect("staffPhrase" in without.error).toBe(false);
  });
});
