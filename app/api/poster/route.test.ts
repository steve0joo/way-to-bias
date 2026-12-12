import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LlmError } from "@/lib/llm/claude";
import type { PosterReadResult } from "@/types/contracts";

import { NoticeError } from "@/lib/notice/client";

const { readPoster, readTicketPage, fetchNotice } = vi.hoisted(() => ({ readPoster: vi.fn(), readTicketPage: vi.fn(), fetchNotice: vi.fn() }));
vi.mock("@/lib/poster/readPoster", () => ({ readPoster, readTicketPage }));
vi.mock("@/lib/notice/client", async (orig) => ({ ...(await orig<object>()), fetchNotice }));

import { POST } from "./route";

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
  readTicketPage.mockReset();
  fetchNotice.mockReset();
});

describe("POST /api/poster with a ticket link", () => {
  const NOL = "https://nol.yanolja.com/ticket/products/26007138";
  const page = { url: NOL, text: "장소 KSPO DOME" };

  it("reads the whole ticket page and judges the venue from it", async () => {
    fetchNotice.mockResolvedValue(page);
    readTicketPage.mockResolvedValue(result);
    const res = await post({ noticeUrl: ` ${NOL} ` });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(result);
    expect(fetchNotice).toHaveBeenCalledWith(NOL, { wholePage: true });
    expect(readTicketPage.mock.calls[0][0]).toEqual(page);
    expect(readPoster).not.toHaveBeenCalled();
  });

  it("rejects a site that isn't allowed, and a body with both a link and a photo", async () => {
    const bad = await (await post({ noticeUrl: "https://evil.example/x" })).json();
    expect(bad.error).toMatchObject({ code: "BAD_INPUT", messageEn: "That link isn't a ticket page I can read. Paste the ticket page from NOL, Interpark or Melon Ticket, or upload the poster." });
    const both = await post({ noticeUrl: NOL, imageBase64: "aA==", mediaType: "image/jpeg" });
    expect(both.status).toBe(400);
    expect(fetchNotice).not.toHaveBeenCalled();
  });

  it("says it couldn't open the page when the fetch fails", async () => {
    fetchNotice.mockRejectedValue(new NoticeError("UPSTREAM_TIMEOUT", "t", true));
    const body = await (await post({ noticeUrl: NOL })).json();
    expect(body.error).toMatchObject({ code: "UPSTREAM_TIMEOUT", messageEn: "Couldn't open the ticket page.", retryable: true });
    expect(readTicketPage).not.toHaveBeenCalled();
  });

  it("turns a model failure on the page into the same retryable error", async () => {
    fetchNotice.mockResolvedValue(page);
    readTicketPage.mockRejectedValue(new LlmError("UPSTREAM_ERROR", "x", true));
    const body = await (await post({ noticeUrl: NOL })).json();
    expect(body.error).toMatchObject({ code: "UPSTREAM_ERROR", messageEn: "Couldn't read the ticket page right now." });
  });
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
