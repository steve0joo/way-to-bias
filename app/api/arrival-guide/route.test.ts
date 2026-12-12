import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LlmError } from "@/lib/llm/claude";

const { buildGuide, fetchNotice } = vi.hoisted(() => ({ buildGuide: vi.fn(), fetchNotice: vi.fn() }));
vi.mock("@/lib/guide/buildGuide", async (orig) => ({ ...(await orig<object>()), buildGuide }));
const { readNoticeBodies } = vi.hoisted(() => ({ readNoticeBodies: vi.fn(async () => ({})) }));
vi.mock("@/lib/notices/readBodies", () => ({ readNoticeBodies }));
vi.mock("@/lib/notice/client", async (orig) => ({ ...(await orig<object>()), fetchNotice }));

import { costlyRouteLimiter } from "@/lib/http/rateLimit";
import { POST } from "./route";

const post = (body: unknown, url = "http://localhost/api/arrival-guide") =>
  POST(new Request(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }));

const guide = { followUp: null, steps: [], lineFound: false, staffPhrase: { ko: "a", en: "b" } };
const profile = { seat: "standing", goodsPreordered: false, wantsGoods: true };
const NOL = "https://nol.yanolja.com/ticket/products/26007138";

afterEach(() => {
  vi.unstubAllEnvs();
  costlyRouteLimiter.reset();
  buildGuide.mockReset();
  fetchNotice.mockReset();
});

describe("POST /api/arrival-guide with MOCK_MODE", () => {
  beforeEach(() => vi.stubEnv("MOCK_MODE", "1"));
  it("serves the guide and follow_up mocks", async () => {
    expect((await (await post({})).json()).steps).toHaveLength(2);
    expect((await (await post({}, "http://localhost/api/arrival-guide?mock=follow_up")).json()).followUp).toBe("wants_goods");
  });
});

describe("POST /api/arrival-guide", () => {
  it("passes the venue, a clean profile, valid notices and the ticket page", async () => {
    buildGuide.mockResolvedValue(guide);
    fetchNotice.mockResolvedValue({ url: NOL, text: "t" });
    const res = await post({ venueId: "kspo-dome", profile: { ...profile, extra: 1 }, officialNotices: [{ id: "bad" }], noticeUrl: NOL });
    expect(res.status).toBe(200);
    const input = buildGuide.mock.calls[0][0];
    expect(input.venue.id).toBe("kspo-dome");
    expect(input.profile).toEqual(profile);
    expect(input.officialNotices).toEqual([]);
    expect(input.officialPosts).toEqual([]);
    expect(input.noticeBodies).toEqual({});
    expect(input.notice).toEqual({ url: NOL, text: "t" });
  });

  it("uses unknown for a missing or odd profile and marks an unreadable page", async () => {
    buildGuide.mockResolvedValue(guide);
    fetchNotice.mockRejectedValue(new Error("down"));
    await post({ venueId: "kspo-dome", profile: { seat: "vip", goodsPreordered: "yes" }, noticeUrl: NOL });
    const input = buildGuide.mock.calls[0][0];
    expect(input.profile).toEqual({ seat: "unknown", goodsPreordered: null });
    expect(input.notice).toBe("unavailable");
  });

  it("rejects an unknown venue and a ticket site that isn't allowed", async () => {
    expect((await post({ venueId: "nowhere", profile })).status).toBe(400);
    expect((await post({ venueId: "kspo-dome", profile, noticeUrl: "https://evil.example/" })).status).toBe(400);
    expect(buildGuide).not.toHaveBeenCalled();
  });

  it("maps a model failure to an error with a staff phrase", async () => {
    buildGuide.mockRejectedValue(new LlmError("UPSTREAM_TIMEOUT", "t", true));
    const body = await (await post({ venueId: "kspo-dome", profile })).json();
    expect(body.error).toMatchObject({ code: "UPSTREAM_TIMEOUT", messageEn: "Couldn't plan your way in right now.", retryable: true });
    expect(body.error.staffPhrase.ko).toBeTruthy();
  });
});

describe("POST /api/arrival-guide rate limit", () => {
  const from = (ip: string) =>
    POST(new Request("http://localhost/api/arrival-guide", { method: "POST", headers: { "x-forwarded-for": ip }, body: JSON.stringify({ venueId: "kspo-dome", profile }) }));

  it("answers 429 with retry hints once an address passes its quota, without calling Claude", async () => {
    buildGuide.mockResolvedValue(guide);
    for (let i = 0; i < 10; i++) expect((await from("9.9.9.9")).status).toBe(200);
    const res = await from("9.9.9.9");
    expect(res.status).toBe(429);
    expect(Number(res.headers.get("retry-after"))).toBeGreaterThan(0);
    const error = (await res.json()).error;
    expect(error.code).toBe("RATE_LIMITED");
    expect(error.retryable).toBe(true);
    expect(error.staffPhrase.ko).toBeTruthy();
    expect(buildGuide).toHaveBeenCalledTimes(10);
  });

  it("keeps other addresses unaffected", async () => {
    buildGuide.mockResolvedValue(guide);
    for (let i = 0; i < 11; i++) await from("9.9.9.9");
    expect((await from("8.8.8.8")).status).toBe(200);
  });

  it("counts requests rejected for bad input too", async () => {
    for (let i = 0; i < 10; i++) await POST(new Request("http://localhost/api/arrival-guide", { method: "POST", headers: { "x-forwarded-for": "7.7.7.7" }, body: "{}" }));
    expect((await from("7.7.7.7")).status).toBe(429);
  });

  it("leaves MOCK_MODE untouched", async () => {
    vi.stubEnv("MOCK_MODE", "1");
    for (let i = 0; i < 12; i++) expect((await from("9.9.9.9")).status).toBe(200);
  });
});
