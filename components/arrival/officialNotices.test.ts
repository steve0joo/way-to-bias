import { afterEach, describe, expect, it, vi } from "vitest";
import { concertKey } from "@/lib/venues/concert";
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
    expect(savedNotices(concertKey(req))).toEqual(notices);
  });

  it("keeps the old list when the agent fails", async () => {
    const key = concertKey({ venueId: "kspo-dome" });
    saveNotices(key, notices);
    const fetcher = vi.fn().mockRejectedValue(new Error("down"));
    await expect(requestNotices({ venueId: "kspo-dome" }, fetcher)).rejects.toThrow("down");
    expect(savedNotices(key)).toEqual(notices);
  });

  it("does not save a reply that arrives after the app was reset", async () => {
    let reply!: (v: unknown) => void;
    const fetcher = vi.fn(() => new Promise((r) => (reply = r)));
    const pending = requestNotices({ venueId: "kspo-dome" }, fetcher as never);
    localStorage.clear();
    reply({ notices });
    await expect(pending).resolves.toEqual(notices);
    expect(localStorage.getItem(noticesKey(concertKey({ venueId: "kspo-dome" })))).toBeNull();
  });

  it("asks once while the same concert's request is still running and saves its reply", async () => {
    let reply!: (v: unknown) => void;
    const fetcher = vi.fn(() => new Promise((r) => (reply = r)));
    const req = { venueId: "kspo-dome" as const, artist: "NOVA9" };
    const first = requestNotices(req, fetcher as never);
    const second = requestNotices(req, fetcher as never);
    expect(fetcher).toHaveBeenCalledTimes(1);
    reply({ notices });
    await expect(second).resolves.toEqual(notices);
    await first;
    expect(savedNotices(concertKey(req))).toEqual(notices);
  });
});
