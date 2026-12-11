import { describe, expect, it } from "vitest";
import { API_ERROR_STATUS, apiErrorResponse } from "./apiError";

describe("apiErrorResponse", () => {
  it("maps codes to HTTP status and default retryable", async () => {
    const r = apiErrorResponse("UPSTREAM_TIMEOUT", "Timed out.");
    expect(r.status).toBe(504);
    expect(await r.json()).toEqual({ error: { code: "UPSTREAM_TIMEOUT", messageEn: "Timed out.", retryable: true } });
    expect(apiErrorResponse("BAD_INPUT", "x").status).toBe(400);
    expect((await apiErrorResponse("BAD_INPUT", "x").json()).error.retryable).toBe(false);
  });

  it("includes staffPhrase when given", async () => {
    const staffPhrase = { ko: "도움이 필요해요", en: "I need help" };
    const body = await apiErrorResponse("NOT_FOUND", "Not found.", { staffPhrase }).json();
    expect(body.error.staffPhrase).toEqual(staffPhrase);
  });

  it("lets the caller override retryable", async () => {
    const body = await apiErrorResponse("INTERNAL", "x", { retryable: true }).json();
    expect(body.error.retryable).toBe(true);
  });

  it("uses the recommended status for every code", () => {
    expect(API_ERROR_STATUS).toEqual({
      BAD_INPUT: 400,
      NOT_FOUND: 404,
      RATE_LIMITED: 429,
      INTERNAL: 500,
      UPSTREAM_ERROR: 502,
      UPSTREAM_TIMEOUT: 504,
    });
  });
});
