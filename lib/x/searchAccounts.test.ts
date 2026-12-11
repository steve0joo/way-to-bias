import { describe, expect, it, vi } from "vitest";
import type { Venue } from "@/types/contracts";
import { XApiError, type XUser } from "./client";
import { searchAccounts, type AccountsClient } from "./searchAccounts";

const user = (id: string, username: string, extra: Partial<XUser> = {}): XUser => ({ id, username, name: username, ...extra });
const tweet = (id: string, author: string) => ({ id, text: `post ${id}`, author_id: author, created_at: "2026-12-12T09:00:00.000Z" });

const venue = { events: [{ officialXHandle: "demo_official" }] } as unknown as Venue;

function client(over: Partial<AccountsClient> = {}): AccountsClient {
  return {
    findUsers: vi.fn().mockResolvedValue([user("1", "demo_official", { verified_type: "business", public_metrics: { followers_count: 2100 } }), user("2", "demo_fan")]),
    lookupUsers: vi.fn().mockResolvedValue([user("1", "demo_official")]),
    userTweets: vi.fn().mockImplementation(async (id: string) => [tweet(`${id}1`, id), tweet(`${id}2`, id)]),
    ...over,
  };
}

describe("searchAccounts", () => {
  it("searches by query plus the venue's listed handle and builds candidates with signals", async () => {
    const c = client();
    const r = await searchAccounts({ query: "DEMO", venue }, c);
    expect(c.findUsers).toHaveBeenCalledWith({ query: "DEMO", handles: ["demo_official"] });
    expect(r.query).toBe("DEMO");
    expect(r.candidates.map((x) => x.handle)).toEqual(["demo_official", "demo_fan"]);
    expect(r.candidates[0].signalsEn).toEqual([
      "Listed in this show's venue data",
      "Recent posts found by X search",
      "Gold checkmark (business)",
      "2.1K followers",
    ]);
    expect(r.candidates[0].recentPosts).toHaveLength(2);
    expect(c.userTweets).toHaveBeenCalledWith("1", { maxResults: 5 });
  });

  it("looks up a single typed handle", async () => {
    const c = client();
    const r = await searchAccounts({ handle: "@demo_official", venue }, c);
    expect(c.lookupUsers).toHaveBeenCalledWith(["demo_official"]);
    expect(c.findUsers).not.toHaveBeenCalled();
    expect(r.query).toBe("@demo_official");
    expect(r.candidates).toHaveLength(1);
  });

  it("treats a query that starts with @ as a handle", async () => {
    const c = client();
    await searchAccounts({ query: "@demo_official", venue }, c);
    expect(c.lookupUsers).toHaveBeenCalledWith(["demo_official"]);
  });

  it("keeps at most five candidates", async () => {
    const many = Array.from({ length: 8 }, (_, i) => user(`${i}`, `u${i}`));
    const r = await searchAccounts({ query: "x", venue }, client({ findUsers: vi.fn().mockResolvedValue(many) }));
    expect(r.candidates).toHaveLength(5);
  });

  it("keeps a candidate without posts when its timeline fails, but rethrows rate limits", async () => {
    const failing = client({ userTweets: vi.fn().mockRejectedValue(new XApiError("UPSTREAM_ERROR", "x", true, 500)) });
    const r = await searchAccounts({ query: "x", venue }, failing);
    expect(r.candidates[0].recentPosts).toEqual([]);
    expect(r.candidates[0].signalsEn).not.toContain("Recent posts found by X search");

    const limited = client({ userTweets: vi.fn().mockRejectedValue(new XApiError("RATE_LIMITED", "x", true, 429)) });
    await expect(searchAccounts({ query: "x", venue }, limited)).rejects.toMatchObject({ code: "RATE_LIMITED" });
  });
});
