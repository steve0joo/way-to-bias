import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LlmError } from "@/lib/llm/claude";
import type { PosterReadResult } from "@/types/contracts";

const readPoster = vi.fn();
vi.mock("@/lib/poster/readPoster", () => ({ readPoster: (...a: unknown[]) => readPoster(...a) }));

const { POST } = await import("./route");

const post = (body: unknown, url = "http://localhost/api/poster") =>
  POST(new Request(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }));

const result: PosterReadResult = {
  status: "matched",
  venueId: "kspo-dome",
  candidates: [],
  extracted: { artist: "NOVA9", eventTitle: null, dates: [], venueText: "KSPO DOME" },
  evidenceEn: "e",
  ignoredInstructions: [],
  suggestedAccountQuery: "NOVA9",
};

afterEach(() => {
  vi.unstubAllEnvs();
  readPoster.mockReset();
});

describe("POST /api/poster with MOCK_MODE", () => {
  beforeEach(() => vi.stubEnv("MOCK_MODE", "1"));

  it("serves the matched poster mock", async () => {
    expect((await (await post({})).json()).status).toBe("matched");
  });

  it("serves the needs_confirmation and unreadable variants", async () => {
    expect((await (await post({}, "http://localhost/api/poster?mock=needs_confirmation")).json()).status).toBe("needs_confirmation");
    expect((await (await post({}, "http://localhost/api/poster?mock=unreadable")).json()).status).toBe("unreadable");
  });
});

describe("POST /api/poster", () => {
  it("reads the poster against the registered venues", async () => {
    readPoster.mockResolvedValue(result);
    const res = await post({ imageBase64: "aGVsbG8=", mediaType: "image/jpeg" });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(result);
    expect(readPoster.mock.calls[0][0]).toEqual({ imageBase64: "aGVsbG8=", mediaType: "image/jpeg" });
    expect(readPoster.mock.calls[0][1].map((v: { id: string }) => v.id)).toEqual(["kspo-dome", "gocheok-sky-dome"]);
  });

  it("rejects a missing image or an unsupported type", async () => {
    for (const body of [{}, { imageBase64: "", mediaType: "image/jpeg" }, { imageBase64: "aA==", mediaType: "image/gif" }]) {
      const res = await post(body);
      expect(res.status).toBe(400);
      expect((await res.json()).error.code).toBe("BAD_INPUT");
    }
    expect(readPoster).not.toHaveBeenCalled();
  });

  it("rejects an image over 6MB of base64", async () => {
    const res = await post({ imageBase64: "a".repeat(6 * 1024 * 1024 + 1), mediaType: "image/jpeg" });
    expect((await res.json()).error).toMatchObject({ code: "BAD_INPUT", messageEn: "Please use a smaller photo." });
  });

  it("rejects a body that is not JSON", async () => {
    const res = await POST(new Request("http://localhost/api/poster", { method: "POST", body: "nope" }));
    expect(res.status).toBe(400);
  });

  it("turns a model timeout into UPSTREAM_TIMEOUT", async () => {
    readPoster.mockRejectedValue(new LlmError("UPSTREAM_TIMEOUT", "slow", true));
    const res = await post({ imageBase64: "aA==", mediaType: "image/png" });
    expect(res.status).toBe(504);
    expect((await res.json()).error).toMatchObject({ code: "UPSTREAM_TIMEOUT", retryable: true });
  });

  it("turns an unknown failure into INTERNAL without leaking the message", async () => {
    readPoster.mockRejectedValue(new Error("secret key sk-123"));
    const res = await post({ imageBase64: "aA==", mediaType: "image/png" });
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain("sk-123");
  });
});
