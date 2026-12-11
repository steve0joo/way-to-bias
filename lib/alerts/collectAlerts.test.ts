import { describe, expect, it, vi } from "vitest";
import { collectAlerts, kstIso } from "./collectAlerts";

const user = { id: "9", username: "demo_official", name: "Demo" };
const tweet = (id: string, text: string, created_at: string) => ({ id, text, created_at, author_id: "9" });

const deps = (over = {}) => ({
  client: {
    lookupUsers: vi.fn().mockResolvedValue([user]),
    userTweets: vi.fn().mockResolvedValue([
      tweet("1", "공식 MD 부스는 11시에 엽니다", "2026-12-12T01:10:00.000Z"),
      tweet("2", "오늘도 감사해요", "2026-12-12T01:20:00.000Z"),
    ]),
  },
  classify: vi.fn().mockImplementation(async ({ posts, checkedAt }) => ({ alerts: [], scannedPosts: posts.length, checkedAt })),
  users: new Map(),
  ...over,
});

describe("kstIso", () => {
  it("writes the time in Korean time", () => {
    expect(kstIso(new Date("2026-12-12T01:02:03.456Z"))).toBe("2026-12-12T10:02:03+09:00");
  });
});

describe("collectAlerts", () => {
  it("reads the account's posts since the last check and classifies them", async () => {
    const d = deps();
    const now = new Date("2026-12-12T01:30:00Z");
    const r = await collectAlerts({ handle: "@demo_official", since: "2026-12-12T10:00:00+09:00", now }, d);
    expect(d.client.lookupUsers).toHaveBeenCalledWith(["demo_official"]);
    expect(d.client.userTweets).toHaveBeenCalledWith("9", { startTime: "2026-12-12T01:00:00.000Z", maxResults: 20 });
    const call = d.classify.mock.calls[0][0];
    expect(call.posts.map((p: { id: string }) => p.id)).toEqual(["1", "2"]);
    expect(call.posts[0].url).toBe("https://x.com/demo_official/status/1");
    expect(call.since).toBe("2026-12-12T10:00:00+09:00");
    expect(r.checkedAt).toBe("2026-12-12T10:30:00+09:00");
  });

  it("looks the user up once per handle", async () => {
    const d = deps();
    const input = { handle: "demo_official", since: "2026-12-12T10:00:00+09:00", now: new Date("2026-12-12T01:30:00Z") };
    await collectAlerts(input, d);
    await collectAlerts(input, d);
    expect(d.client.lookupUsers).toHaveBeenCalledTimes(1);
  });

  it("returns no alerts for a handle X doesn't know", async () => {
    const d = deps({ client: { lookupUsers: vi.fn().mockResolvedValue([]), userTweets: vi.fn() } });
    const r = await collectAlerts({ handle: "ghost", since: "2026-12-12T10:00:00+09:00", now: new Date("2026-12-12T01:30:00Z") }, d);
    expect(r).toEqual({ alerts: [], scannedPosts: 0, checkedAt: "2026-12-12T10:30:00+09:00" });
    expect(d.classify).not.toHaveBeenCalled();
  });
});
