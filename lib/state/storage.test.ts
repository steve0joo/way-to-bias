import { beforeEach, describe, expect, it } from "vitest";
import routeMock from "@/mocks/route.gwanghwamun-kspo.json";
import type { AppState, Route, Subscription } from "@/types/contracts";
import { initialState } from "./reducer";
import {
  DEMO_KEY,
  STATE_KEY,
  TAB_KEY,
  clearAppStorage,
  clearAppStorageOnNewTab,
  defaultDemoSettings,
  loadDemoSettings,
  loadState,
  saveDemoSettings,
  saveState,
} from "./storage";

const route = routeMock as Route;
const subscription: Subscription = {
  userId: null,
  handle: "bts_bighit",
  displayName: "BTS",
  venueId: "kspo-dome",
  subscribedAt: "2026-12-12T09:00:00Z",
};

describe("app state storage", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it("uses the agreed keys", () => {
    expect(STATE_KEY).toBe("choiae.state.v1");
    expect(DEMO_KEY).toBe("choiae.demo.v1");
    expect(TAB_KEY).toBe("choiae.tab.v1");
  });

  it("loads the same state it saved", () => {
    const state: AppState = {
      phase: "navigate",
      venueId: "kspo-dome",
      subscription,
      origin: route.origin,
      route,
      stepIndex: 3,
      mode: "sim",
    };
    saveState(localStorage, state);
    expect(loadState(localStorage)).toEqual(state);
  });

  it("returns the initial state when nothing is saved", () => {
    expect(loadState(localStorage)).toEqual(initialState);
  });

  it("returns the initial state when the JSON is broken", () => {
    localStorage.setItem(STATE_KEY, "{not json");
    expect(loadState(localStorage)).toEqual(initialState);
  });

  it("returns the initial state for an unknown phase", () => {
    localStorage.setItem(STATE_KEY, JSON.stringify({ phase: "boarding", stepIndex: 0, mode: "gps" }));
    expect(loadState(localStorage)).toEqual(initialState);
  });

  it("returns to origin when navigate has no route but a venue is known", () => {
    localStorage.setItem(
      STATE_KEY,
      JSON.stringify({ phase: "navigate", venueId: "kspo-dome", subscription, stepIndex: 5, mode: "sim" }),
    );
    const loaded = loadState(localStorage);
    expect(loaded.phase).toBe("origin");
    expect(loaded.venueId).toBe("kspo-dome");
    expect(loaded.subscription).toEqual(subscription);
    expect(loaded.route).toBeUndefined();
    expect(loaded.stepIndex).toBe(0);
  });

  it("returns the initial state when navigate has neither route nor venue", () => {
    localStorage.setItem(STATE_KEY, JSON.stringify({ phase: "navigate", stepIndex: 5, mode: "gps" }));
    expect(loadState(localStorage)).toEqual(initialState);
  });

  it("does not throw when setItem throws", () => {
    const full = {
      ...localStorage,
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    } as Storage;
    expect(() => saveState(full, initialState)).not.toThrow();
  });

  it("clearAppStorage removes every key except the demo settings", () => {
    localStorage.setItem(STATE_KEY, JSON.stringify(initialState));
    localStorage.setItem("choiae.alerts.seen", "[]");
    localStorage.setItem("other.key", "x");
    localStorage.setItem(DEMO_KEY, JSON.stringify({ simSegmentSec: 3, alertPollSec: 30 }));
    clearAppStorage(localStorage);
    expect(localStorage.getItem(STATE_KEY)).toBeNull();
    expect(localStorage.getItem("choiae.alerts.seen")).toBeNull();
    expect(localStorage.getItem("other.key")).toBeNull();
    expect(localStorage.getItem(DEMO_KEY)).toBe(JSON.stringify({ simSegmentSec: 3, alertPollSec: 30 }));
    expect(localStorage.length).toBe(1);
  });

  it("demo settings default to 6 and 60", () => {
    expect(defaultDemoSettings).toEqual({ simSegmentSec: 6, alertPollSec: 60 });
    expect(loadDemoSettings(localStorage)).toEqual(defaultDemoSettings);
  });

  it("loads the demo settings it saved", () => {
    saveDemoSettings(localStorage, { simSegmentSec: 12, alertPollSec: 30 });
    expect(loadDemoSettings(localStorage)).toEqual({ simSegmentSec: 12, alertPollSec: 30 });
  });

  it("replaces out-of-range demo settings with the defaults", () => {
    localStorage.setItem(DEMO_KEY, JSON.stringify({ simSegmentSec: 5, alertPollSec: 30 }));
    expect(loadDemoSettings(localStorage)).toEqual({ simSegmentSec: 6, alertPollSec: 30 });
    localStorage.setItem(DEMO_KEY, JSON.stringify({ simSegmentSec: 3, alertPollSec: 1 }));
    expect(loadDemoSettings(localStorage)).toEqual({ simSegmentSec: 3, alertPollSec: 60 });
    localStorage.setItem(DEMO_KEY, "{broken");
    expect(loadDemoSettings(localStorage)).toEqual(defaultDemoSettings);
  });

  it("clears everything except the demo settings in a tab that has no mark and marks the tab", () => {
    saveState(localStorage, { phase: "arrived", venueId: "kspo-dome", subscription, stepIndex: 0, mode: "gps" });
    localStorage.setItem("choiae.fan.v2:nova9", "{}");
    localStorage.setItem("choiae.notices.v2:nova9", "[]");
    saveDemoSettings(localStorage, { simSegmentSec: 12, alertPollSec: 30 });
    clearAppStorageOnNewTab(sessionStorage, localStorage);
    expect(localStorage.getItem(STATE_KEY)).toBeNull();
    expect(localStorage.getItem("choiae.fan.v2:nova9")).toBeNull();
    expect(localStorage.getItem("choiae.notices.v2:nova9")).toBeNull();
    expect(loadState(localStorage)).toEqual(initialState);
    expect(loadDemoSettings(localStorage)).toEqual({ simSegmentSec: 12, alertPollSec: 30 });
    expect(sessionStorage.getItem(TAB_KEY)).not.toBeNull();
  });

  it("keeps the saved state when the same tab loads again", () => {
    const state: AppState = { phase: "navigate", venueId: "kspo-dome", origin: route.origin, route, stepIndex: 3, mode: "sim" };
    clearAppStorageOnNewTab(sessionStorage, localStorage);
    saveState(localStorage, state);
    localStorage.setItem("choiae.fan.v2:nova9", "{}");
    clearAppStorageOnNewTab(sessionStorage, localStorage);
    expect(loadState(localStorage)).toEqual(state);
    expect(localStorage.getItem("choiae.fan.v2:nova9")).toBe("{}");
  });

  it("does not throw when the tab mark cannot be written", () => {
    const blocked = {
      getItem: () => null,
      setItem: () => {
        throw new Error("blocked");
      },
    } as unknown as Storage;
    saveState(localStorage, { phase: "account", venueId: "kspo-dome", stepIndex: 0, mode: "gps" });
    expect(() => clearAppStorageOnNewTab(blocked, localStorage)).not.toThrow();
    expect(localStorage.getItem(STATE_KEY)).toBeNull();
  });
});
