import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AlertsResult, Subscription } from "@/types/contracts";
import { useAlertPolling } from "./useAlertPolling";

const sub: Subscription = { userId: "9", handle: "demo_official", displayName: "Demo", venueId: "kspo-dome", subscribedAt: "2026-12-12T09:00:00Z" };
const ok = (checkedAt: string, ids: string[] = []): AlertsResult => ({
  alerts: ids.map((id) => ({
    id,
    category: "goods",
    titleEn: "t",
    summaryEn: "s",
    quote: "q",
    post: { id, handle: "demo_official", text: "q", createdAt: checkedAt, url: "u", hasMedia: null },
  })),
  scannedPosts: ids.length,
  checkedAt,
});

const setHidden = (hidden: boolean) => {
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => (hidden ? "hidden" : "visible") });
  document.dispatchEvent(new Event("visibilitychange"));
};

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  setHidden(false);
});
afterEach(() => vi.useRealTimers());

const flush = () => act(async () => {
  await vi.advanceTimersByTimeAsync(0);
});

describe("useAlertPolling", () => {
  it("does nothing without a subscription", async () => {
    const fetcher = vi.fn();
    const { result } = renderHook(() => useAlertPolling(undefined, { fetcher }));
    await flush();
    expect(fetcher).not.toHaveBeenCalled();
    expect(result.current.status).toBe("off");
  });

  it("asks first with subscribedAt, then with the last checkedAt", async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(ok("T1")).mockResolvedValueOnce(ok("T2"));
    const { result } = renderHook(() => useAlertPolling(sub, { fetcher, intervalMs: 1000 }));
    await flush();
    expect(fetcher).toHaveBeenLastCalledWith({ handle: "demo_official", since: sub.subscribedAt, venueId: "kspo-dome" });
    expect(result.current).toMatchObject({ status: "watching", checkedAt: "T1" });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(fetcher).toHaveBeenLastCalledWith(expect.objectContaining({ since: "T1" }));
  });

  it("stops while the tab is hidden and checks again when it comes back", async () => {
    const fetcher = vi.fn().mockResolvedValue(ok("T1"));
    renderHook(() => useAlertPolling(sub, { fetcher, intervalMs: 1000 }));
    await flush();
    act(() => setHidden(true));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });
    expect(fetcher).toHaveBeenCalledTimes(1);
    act(() => setHidden(false));
    await flush();
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("shows a new alert once and keeps the list across reloads", async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(ok("T1", ["1"])).mockResolvedValue(ok("T2", ["1"]));
    const first = renderHook(() => useAlertPolling(sub, { fetcher, intervalMs: 1000 }));
    await flush();
    expect(first.result.current.fresh.map((a) => a.id)).toEqual(["1"]);
    act(() => first.result.current.acknowledge("1"));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(first.result.current.fresh).toEqual([]);
    first.unmount();

    const again = renderHook(() => useAlertPolling(sub, { fetcher, intervalMs: 1000 }));
    await flush();
    expect(again.result.current.alerts.map((a) => a.id)).toEqual(["1"]);
    expect(again.result.current.fresh).toEqual([]);
  });

  it("pauses after three failures and stops asking until retry", async () => {
    const fetcher = vi.fn().mockRejectedValue(new Error("down"));
    const { result } = renderHook(() => useAlertPolling(sub, { fetcher, intervalMs: 1000 }));
    await flush();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });
    expect(result.current.status).toBe("paused");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });
    expect(fetcher).toHaveBeenCalledTimes(3);
    fetcher.mockResolvedValue(ok("T9"));
    act(() => result.current.retry());
    await flush();
    expect(result.current.status).toBe("watching");
  });
});
