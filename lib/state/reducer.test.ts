import { describe, expect, it } from "vitest";
import posterMock from "@/mocks/poster.matched.json";
import routeMock from "@/mocks/route.gwanghwamun-kspo.json";
import type { AppState, PosterReadResult, Route, Subscription } from "@/types/contracts";
import { appReducer, initialState } from "./reducer";

const poster = posterMock as PosterReadResult;
const route = routeMock as Route;
const subscription: Subscription = {
  userId: "1",
  handle: "bts_bighit",
  displayName: "BTS",
  venueId: "kspo-dome",
  subscribedAt: "2026-12-12T09:00:00Z",
};
const navigating: AppState = {
  phase: "navigate",
  venueId: "kspo-dome",
  poster,
  subscription,
  origin: route.origin,
  route,
  stepIndex: 4,
  mode: "sim",
};

describe("appReducer", () => {
  it("starts at the poster phase on GPS", () => {
    expect(initialState).toEqual({ phase: "poster", stepIndex: 0, mode: "gps" });
  });

  it("posterConfirmed moves to account and keeps venueId and poster", () => {
    const next = appReducer(initialState, { type: "posterConfirmed", venueId: "kspo-dome", poster });
    expect(next.phase).toBe("account");
    expect(next.venueId).toBe("kspo-dome");
    expect(next.poster).toBe(poster);
  });

  it("posterConfirmed keeps the notice link the fan started from", () => {
    const noticeUrl = "https://nol.yanolja.com/ticket/products/26007138";
    const next = appReducer(initialState, { type: "posterConfirmed", venueId: "kspo-dome", poster, noticeUrl });
    expect(next.noticeUrl).toBe(noticeUrl);
  });

  it("posterConfirmed without a notice link drops the earlier one", () => {
    const withLink: AppState = { ...initialState, noticeUrl: "https://nol.yanolja.com/ticket/products/1" };
    const next = appReducer(withLink, { type: "posterConfirmed", venueId: "kspo-dome", poster });
    expect(next.noticeUrl).toBeUndefined();
  });

  it("subscribed in account moves to origin with the subscription", () => {
    const account: AppState = { ...initialState, phase: "account", venueId: "kspo-dome" };
    const next = appReducer(account, { type: "subscribed", subscription });
    expect(next.phase).toBe("origin");
    expect(next.subscription).toBe(subscription);
  });

  it("subscribed in arrived keeps the phase and only changes the subscription", () => {
    const arrived: AppState = { ...navigating, phase: "arrived", subscription: undefined };
    const next = appReducer(arrived, { type: "subscribed", subscription });
    expect(next).toEqual({ ...arrived, subscription });
  });

  it("accountSkipped moves to origin", () => {
    const account: AppState = { ...initialState, phase: "account", venueId: "kspo-dome" };
    expect(appReducer(account, { type: "accountSkipped" }).phase).toBe("origin");
  });

  it("routeReady moves to navigate at step 0", () => {
    const origin: AppState = { ...initialState, phase: "origin", venueId: "kspo-dome", stepIndex: 3 };
    const next = appReducer(origin, { type: "routeReady", origin: route.origin, route });
    expect(next.phase).toBe("navigate");
    expect(next.stepIndex).toBe(0);
    expect(next.route).toBe(route);
    expect(next.origin).toBe(route.origin);
  });

  it("stepChanged clamps the index to the route steps", () => {
    expect(appReducer(navigating, { type: "stepChanged", index: 99 }).stepIndex).toBe(9);
    expect(appReducer(navigating, { type: "stepChanged", index: -3 }).stepIndex).toBe(0);
    expect(appReducer(navigating, { type: "stepChanged", index: 2 }).stepIndex).toBe(2);
  });

  it("modeChanged sets the move mode", () => {
    expect(appReducer(navigating, { type: "modeChanged", mode: "gps" }).mode).toBe("gps");
  });

  it("originChangeRequested goes back to origin and clears route and origin", () => {
    const next = appReducer(navigating, { type: "originChangeRequested" });
    expect(next.phase).toBe("origin");
    expect(next.route).toBeUndefined();
    expect(next.origin).toBeUndefined();
    expect(next.stepIndex).toBe(0);
    expect(next.venueId).toBe("kspo-dome");
    expect(next.subscription).toBe(subscription);
  });

  it("arrived moves to arrived", () => {
    expect(appReducer(navigating, { type: "arrived" }).phase).toBe("arrived");
  });

  it("reset returns the initial state", () => {
    expect(appReducer(navigating, { type: "reset" })).toEqual(initialState);
  });
});
