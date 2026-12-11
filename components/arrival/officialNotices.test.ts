import { afterEach, describe, expect, it, vi } from "vitest";
import mock from "@/mocks/notices.json";
import type { OfficialNotice } from "@/types/contracts";
import { noticesKey, requestNotices, savedNotices, saveNotices } from "./officialNotices";

const notices = mock.notices as OfficialNotice[];

afterEach(() => localStorage.clear());

describe("officialNotices storage", () => {
  it("saves and reads notices per venue", () => {
    expect(savedNotices("kspo-dome")).toEqual([]);
    saveNotices("kspo-dome", notices);
    expect(localStorage.getItem(noticesKey("kspo-dome"))).not.toBeNull();
    expect(savedNotices("kspo-dome")).toEqual(notices);
    expect(savedNotices("gocheok-sky-dome")).toEqual([]);
  });

  it("treats broken storage as empty", () => {
    localStorage.setItem(noticesKey("kspo-dome"), "{not json");
    expect(savedNotices("kspo-dome")).toEqual([]);
    localStorage.setItem(noticesKey("kspo-dome"), JSON.stringify({ notices }));
    expect(savedNotices("kspo-dome")).toEqual([]);
  });
});

describe("requestNotices", () => {
  it("asks the agent and saves what it found", async () => {
    const fetcher = vi.fn().mockResolvedValue({ notices });
    const req = { venueId: "kspo-dome" as const, artist: "NOVA9" };
    await expect(requestNotices(req, fetcher)).resolves.toEqual(notices);
    expect(fetcher).toHaveBeenCalledWith("/api/notices", { method: "POST", body: req });
    expect(savedNotices("kspo-dome")).toEqual(notices);
  });

  it("keeps the old list when the agent fails", async () => {
    saveNotices("kspo-dome", notices);
    const fetcher = vi.fn().mockRejectedValue(new Error("down"));
    await expect(requestNotices({ venueId: "kspo-dome" }, fetcher)).rejects.toThrow("down");
    expect(savedNotices("kspo-dome")).toEqual(notices);
  });

  it("does not save a reply that arrives after the app was reset", async () => {
    let reply!: (v: unknown) => void;
    const fetcher = vi.fn(() => new Promise((r) => (reply = r)));
    const pending = requestNotices({ venueId: "kspo-dome" }, fetcher as never);
    localStorage.clear();
    reply({ notices });
    await expect(pending).resolves.toEqual(notices);
    expect(localStorage.getItem(noticesKey("kspo-dome"))).toBeNull();
  });

  it("keeps only the newest request's reply", async () => {
    const replies: ((v: unknown) => void)[] = [];
    const fetcher = vi.fn(() => new Promise((r) => replies.push(r)));
    const first = requestNotices({ venueId: "kspo-dome" }, fetcher as never);
    const second = requestNotices({ venueId: "kspo-dome" }, fetcher as never);
    replies[1]({ notices: notices.slice(0, 1) });
    await second;
    replies[0]({ notices });
    await first;
    expect(savedNotices("kspo-dome")).toEqual(notices.slice(0, 1));
  });
});
