import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import posterMock from "@/mocks/poster.matched.json";
import type { AppState, PosterReadResult } from "@/types/contracts";
import { initialState } from "./reducer";
import { DEMO_KEY, STATE_KEY } from "./storage";
import { useAppState } from "./useAppState";

const poster = posterMock as PosterReadResult;

describe("useAppState", () => {
  beforeEach(() => localStorage.clear());

  it("returns null before hydration and the saved state after the effect", async () => {
    const saved: AppState = { phase: "account", venueId: "kspo-dome", poster, stepIndex: 0, mode: "gps" };
    localStorage.setItem(STATE_KEY, JSON.stringify(saved));
    const seen: (AppState | null)[] = [];
    const { result } = renderHook(() => {
      const value = useAppState();
      seen.push(value.state);
      return value;
    });
    expect(seen[0]).toBeNull();
    await waitFor(() => expect(result.current.state).toEqual(saved));
  });

  it("writes to localStorage on dispatch", async () => {
    const { result } = renderHook(() => useAppState());
    await waitFor(() => expect(result.current.state).toEqual(initialState));
    act(() => result.current.dispatch({ type: "posterConfirmed", venueId: "kspo-dome", poster }));
    await waitFor(() => {
      const stored = JSON.parse(localStorage.getItem(STATE_KEY) ?? "null") as AppState | null;
      expect(stored?.phase).toBe("account");
      expect(stored?.venueId).toBe("kspo-dome");
    });
  });

  it("reset clears storage and returns to the initial state", async () => {
    localStorage.setItem(STATE_KEY, JSON.stringify({ phase: "origin", venueId: "kspo-dome", stepIndex: 0, mode: "gps" }));
    localStorage.setItem("choiae.alerts.seen", "[\"1\"]");
    localStorage.setItem(DEMO_KEY, JSON.stringify({ simSegmentSec: 12, alertPollSec: 30 }));
    const { result } = renderHook(() => useAppState());
    await waitFor(() => expect(result.current.state?.phase).toBe("origin"));
    act(() => result.current.reset());
    expect(result.current.state).toEqual(initialState);
    expect(localStorage.getItem("choiae.alerts.seen")).toBeNull();
    expect(result.current.demo).toEqual({ simSegmentSec: 12, alertPollSec: 30 });
    expect(localStorage.getItem(DEMO_KEY)).not.toBeNull();
  });

  it("loads and saves the demo settings", async () => {
    localStorage.setItem(DEMO_KEY, JSON.stringify({ simSegmentSec: 3, alertPollSec: 30 }));
    const { result } = renderHook(() => useAppState());
    await waitFor(() => expect(result.current.demo).toEqual({ simSegmentSec: 3, alertPollSec: 30 }));
    act(() => result.current.setDemo({ simSegmentSec: 12, alertPollSec: 60 }));
    expect(result.current.demo).toEqual({ simSegmentSec: 12, alertPollSec: 60 });
    expect(JSON.parse(localStorage.getItem(DEMO_KEY) ?? "null")).toEqual({ simSegmentSec: 12, alertPollSec: 60 });
  });
});
