import { describe, expect, it } from "vitest";
import type { Alert, AlertsResult } from "@/types/contracts";
import { MAX_FAILURES, pollAcknowledged, pollFailed, pollRetried, pollStarted, pollSucceeded } from "./pollState";

const alert = (id: string): Alert => ({
  id,
  category: "goods",
  titleEn: `t${id}`,
  summaryEn: "s",
  quote: "q",
  post: { id, handle: "h", text: "q", createdAt: "2026-12-12T10:00:00+09:00", url: `https://x.com/h/status/${id}`, hasMedia: null },
});
const result = (ids: string[], checkedAt: string): AlertsResult => ({ alerts: ids.map(alert), scannedPosts: ids.length, checkedAt });

describe("pollState", () => {
  it("starts from subscribedAt", () => {
    expect(pollStarted("2026-12-12T09:00:00Z")).toMatchObject({ since: "2026-12-12T09:00:00Z", alerts: [], fresh: [], failures: 0, paused: false });
  });

  it("moves since to the last checkedAt and puts new alerts first", () => {
    let s = pollStarted("T0");
    s = pollSucceeded(s, result(["1"], "T1"));
    s = pollSucceeded(s, result(["2"], "T2"));
    expect(s.since).toBe("T2");
    expect(s.checkedAt).toBe("T2");
    expect(s.alerts.map((a) => a.id)).toEqual(["2", "1"]);
    expect(s.fresh.map((a) => a.id)).toEqual(["2", "1"]);
  });

  it("keeps fresh alerts until acknowledged", () => {
    let s = pollSucceeded(pollStarted("T0"), result(["1", "2"], "T1"));
    s = pollFailed(s);
    expect(s.fresh.map((a) => a.id)).toEqual(["1", "2"]);
    expect(pollAcknowledged(s, "1").fresh.map((a) => a.id)).toEqual(["2"]);
  });

  it("does not show the same id again", () => {
    let s = pollSucceeded(pollStarted("T0"), result(["1"], "T1"));
    s = pollSucceeded(pollAcknowledged(s, "1"), result(["1"], "T2"));
    expect(s.fresh).toEqual([]);
    expect(s.alerts).toHaveLength(1);
  });

  it("keeps saved alerts as already seen", () => {
    const s = pollSucceeded(pollStarted("T0", [alert("1")]), result(["1", "2"], "T1"));
    expect(s.fresh.map((a) => a.id)).toEqual(["2"]);
  });

  it("pauses after three failures in a row and a success resets the count", () => {
    let s = pollFailed(pollFailed(pollStarted("T0")));
    expect(s.paused).toBe(false);
    s = pollSucceeded(s, result([], "T1"));
    expect(s.failures).toBe(0);
    for (let i = 0; i < MAX_FAILURES; i++) s = pollFailed(s);
    expect(s.paused).toBe(true);
    expect(s.since).toBe("T1");
  });

  it("retry clears the pause", () => {
    let s = pollStarted("T0");
    for (let i = 0; i < MAX_FAILURES; i++) s = pollFailed(s);
    expect(pollRetried(s)).toMatchObject({ paused: false, failures: 0 });
  });
});
