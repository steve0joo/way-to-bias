import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LlmError } from "@/lib/llm/claude";

const { findNotices } = vi.hoisted(() => ({ findNotices: vi.fn() }));
vi.mock("@/lib/notices/findNotices", async (orig) => ({ ...(await orig<object>()), findNotices }));

import { POST } from "./route";

const post = (body: unknown, url = "http://localhost/api/notices") =>
  POST(new Request(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }));

afterEach(() => {
  vi.unstubAllEnvs();
  findNotices.mockReset();
});

describe("POST /api/notices with MOCK_MODE", () => {
  beforeEach(() => vi.stubEnv("MOCK_MODE", "1"));
  it("serves the notices mock", async () => {
    const body = await (await post({})).json();
    expect(body.notices).toHaveLength(2);
  });
});

describe("POST /api/notices", () => {
  it("passes the concert to the agent and returns its notices", async () => {
    findNotices.mockResolvedValue([{ id: "nol:1" }]);
    const res = await post({
      venueId: "kspo-dome",
      artist: " BOYNEXTDOOR ",
      eventTitle: "KNOCK ON",
      dates: ["2026-07-17", 3],
      noticeUrl: "https://nol.yanolja.com/ticket/products/26007138",
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ notices: [{ id: "nol:1" }] });
    const [input, now] = findNotices.mock.calls[0];
    expect(input.venue.id).toBe("kspo-dome");
    expect(input.artist).toBe("BOYNEXTDOOR");
    expect(input.dates).toEqual(["2026-07-17"]);
    expect(input.noticeUrl).toBe("https://nol.yanolja.com/ticket/products/26007138");
    expect(Number.isNaN(Date.parse(now))).toBe(false);
  });

  it("drops a ticket URL from a site that isn't allowed", async () => {
    findNotices.mockResolvedValue([]);
    await post({ venueId: "kspo-dome", noticeUrl: "https://evil.example/x" });
    expect(findNotices.mock.calls[0][0].noticeUrl).toBeUndefined();
  });

  it("rejects an unknown venue", async () => {
    const res = await post({ venueId: "nowhere" });
    expect(res.status).toBe(400);
    expect(findNotices).not.toHaveBeenCalled();
  });

  it("turns a model failure into a retryable error", async () => {
    findNotices.mockRejectedValue(new LlmError("UPSTREAM_TIMEOUT", "t", true));
    const res = await post({ venueId: "kspo-dome" });
    const body = await res.json();
    expect(body.error.code).toBe("UPSTREAM_TIMEOUT");
    expect(body.error.messageEn).toBe("Couldn't find official notices.");
    expect(body.error.retryable).toBe(true);
  });
});
