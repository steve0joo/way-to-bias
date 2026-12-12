import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LlmError } from "@/lib/llm/claude";
import { NoticeError } from "@/lib/notice/client";

const { answerQuestion, fetchNotice } = vi.hoisted(() => ({ answerQuestion: vi.fn(), fetchNotice: vi.fn() }));
vi.mock("@/lib/qa/answer", async (orig) => ({ ...(await orig<object>()), answerQuestion }));
const { readNoticeBodies } = vi.hoisted(() => ({ readNoticeBodies: vi.fn(async () => ({})) }));
vi.mock("@/lib/notices/readBodies", () => ({ readNoticeBodies }));
vi.mock("@/lib/notice/client", async (orig) => ({ ...(await orig<object>()), fetchNotice }));

import { costlyRouteLimiter } from "@/lib/http/rateLimit";
import { POST } from "./route";

const post = (body: unknown, url = "http://localhost/api/qa") =>
  POST(new Request(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }));

const answer = { grounded: true, answerEn: "a", citations: [{ kind: "venue", refId: "r", quote: "q" }] };
const xpost = { id: "1", handle: "h", text: "t", createdAt: "2026-12-12T10:00:00+09:00", url: "https://x.com/h/status/1", hasMedia: null };
const NOL = "https://nol.yanolja.com/ticket/products/26007138";

afterEach(() => {
  vi.unstubAllEnvs();
  costlyRouteLimiter.reset();
  answerQuestion.mockReset();
  fetchNotice.mockReset();
});

describe("POST /api/qa with MOCK_MODE", () => {
  beforeEach(() => vi.stubEnv("MOCK_MODE", "1"));
  it("serves the grounded and ungrounded mocks", async () => {
    expect((await (await post({})).json()).grounded).toBe(true);
    expect((await (await post({}, "http://localhost/api/qa?mock=ungrounded")).json()).grounded).toBe(false);
  });
});

describe("POST /api/qa", () => {
  it("answers from the venue and the official posts", async () => {
    answerQuestion.mockResolvedValue(answer);
    const res = await post({ venueId: "kspo-dome", question: " Where is the restroom? ", officialPosts: [xpost] });
    expect(res.status).toBe(200);
    const input = answerQuestion.mock.calls[0][0];
    expect(input.venue.id).toBe("kspo-dome");
    expect(input.question).toBe("Where is the restroom?");
    expect(input.officialPosts).toEqual([xpost]);
    expect(input.notice).toBeUndefined();
    expect(fetchNotice).not.toHaveBeenCalled();
  });

  it("drops malformed posts and keeps at most 20", async () => {
    answerQuestion.mockResolvedValue(answer);
    const many = Array.from({ length: 25 }, (_, i) => ({ ...xpost, id: `${i}` }));
    await post({ venueId: "kspo-dome", question: "q", officialPosts: [{ id: 5 }, ...many] });
    expect(answerQuestion.mock.calls[0][0].officialPosts).toHaveLength(20);
    expect(answerQuestion.mock.calls[0][0].officialPosts[0].id).toBe("0");
  });

  it("reads the notice page and passes it on", async () => {
    answerQuestion.mockResolvedValue(answer);
    fetchNotice.mockResolvedValue({ url: NOL, text: "필수 확인 사항" });
    await post({ venueId: "kspo-dome", question: "q", noticeUrl: NOL });
    expect(fetchNotice.mock.calls[0][0]).toBe(NOL);
    expect(answerQuestion.mock.calls[0][0].notice).toEqual({ url: NOL, text: "필수 확인 사항" });
  });

  it("answers without the notice page when it can't be read", async () => {
    answerQuestion.mockResolvedValue(answer);
    fetchNotice.mockRejectedValue(new NoticeError("UPSTREAM_TIMEOUT", "slow", true));
    await post({ venueId: "kspo-dome", question: "q", noticeUrl: NOL });
    expect(answerQuestion.mock.calls[0][0].notice).toBe("unavailable");
  });

  it("rejects a notice URL from a site that isn't allowed", async () => {
    const res = await post({ venueId: "kspo-dome", question: "q", noticeUrl: "https://evil.example.com/" });
    expect(res.status).toBe(400);
    expect((await res.json()).error.messageEn).toBe("That link isn't a ticket page I can read. Paste the ticket page from NOL, Interpark or Melon Ticket, or upload the poster.");
    expect(fetchNotice).not.toHaveBeenCalled();
  });

  it("rejects an unknown venue, an empty or very long question", async () => {
    for (const body of [{ venueId: "x", question: "q" }, { venueId: "kspo-dome", question: " " }, { venueId: "kspo-dome", question: "a".repeat(501) }]) {
      expect((await post(body)).status).toBe(400);
    }
    expect(answerQuestion).not.toHaveBeenCalled();
  });

  it("maps a model failure to ApiError with a staff phrase", async () => {
    answerQuestion.mockRejectedValue(new LlmError("UPSTREAM_TIMEOUT", "slow", true));
    const res = await post({ venueId: "kspo-dome", question: "q" });
    expect(res.status).toBe(504);
    expect((await res.json()).error.staffPhrase.ko).toBe("도움이 필요해요. 안내 데스크가 어디예요?");
  });
});

describe("POST /api/qa with official notices", () => {
  const saved = {
    id: "weverse:boynextdoor:35805",
    url: "https://weverse.io/boynextdoor/notice/35805",
    title: "t",
    category: "entry",
    quotes: ["q"],
    foundAt: "2026-12-12T03:00:00.000Z",
  };

  it("passes saved notices whose id matches their official url and drops the rest", async () => {
    answerQuestion.mockResolvedValue(answer);
    await post({
      venueId: "kspo-dome",
      question: "q",
      officialNotices: [
        saved,
        { ...saved, id: "weverse:boynextdoor:1" },
        { ...saved, id: "x", url: "https://evil.example/notice/1" },
        { ...saved, quotes: [] },
        { ...saved, category: "rumor" },
      ],
    });
    expect(answerQuestion.mock.calls[0][0].officialNotices).toEqual([saved]);
    expect(readNoticeBodies).toHaveBeenCalledWith([saved]);
  });
});

describe("POST /api/qa rate limit", () => {
  const from = (ip: string) =>
    POST(new Request("http://localhost/api/qa", { method: "POST", headers: { "x-forwarded-for": ip }, body: JSON.stringify({ venueId: "kspo-dome", question: "Where is the restroom?" }) }));

  it("answers 429 with retry hints once an address passes its quota, without calling Claude", async () => {
    answerQuestion.mockResolvedValue(answer);
    for (let i = 0; i < 10; i++) expect((await from("9.9.9.9")).status).toBe(200);
    const res = await from("9.9.9.9");
    expect(res.status).toBe(429);
    expect(Number(res.headers.get("retry-after"))).toBeGreaterThan(0);
    const error = (await res.json()).error;
    expect(error.code).toBe("RATE_LIMITED");
    expect(error.retryable).toBe(true);
    expect(error.staffPhrase.ko).toBeTruthy();
    expect(answerQuestion).toHaveBeenCalledTimes(10);
  });

  it("keeps other addresses unaffected", async () => {
    answerQuestion.mockResolvedValue(answer);
    for (let i = 0; i < 11; i++) await from("9.9.9.9");
    expect((await from("8.8.8.8")).status).toBe(200);
  });

  it("counts requests rejected for bad input too", async () => {
    for (let i = 0; i < 10; i++) await POST(new Request("http://localhost/api/qa", { method: "POST", headers: { "x-forwarded-for": "7.7.7.7" }, body: "{}" }));
    expect((await from("7.7.7.7")).status).toBe(429);
  });

  it("leaves MOCK_MODE untouched", async () => {
    vi.stubEnv("MOCK_MODE", "1");
    for (let i = 0; i < 12; i++) expect((await from("9.9.9.9")).status).toBe(200);
  });
});
