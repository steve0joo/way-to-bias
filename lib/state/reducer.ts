import type { AppState, MoveMode, Origin, PosterReadResult, Route, Subscription, VenueId } from "@/types/contracts";

export type AppAction =
  | { type: "posterConfirmed"; venueId: VenueId; poster: PosterReadResult; noticeUrl?: string }
  | { type: "subscribed"; subscription: Subscription }
  | { type: "accountSkipped" }
  | { type: "routeReady"; origin: Origin; route: Route }
  | { type: "stepChanged"; index: number }
  | { type: "routeSwitched"; index: number }
  | { type: "modeChanged"; mode: MoveMode }
  | { type: "originChangeRequested" }
  | { type: "originBackRequested" }
  | { type: "arrived" }
  | { type: "routeFinished" }
  | { type: "reset" };

export const initialState: AppState = { phase: "poster", stepIndex: 0, mode: "gps" };

function clampStep(index: number, route: Route | undefined): number {
  const last = Math.max(0, (route?.steps.length ?? 0) - 1);
  return Math.min(Math.max(0, Math.trunc(index)), last);
}

function switchRoute(route: Route | undefined, index: number): Route | undefined {
  const alternatives = route?.alternatives;
  if (!route || !alternatives || !Number.isInteger(index) || index < 0 || index >= alternatives.length) {
    return undefined;
  }
  const previous: Route = { ...route };
  delete previous.alternatives;
  return { ...alternatives[index], alternatives: alternatives.map((alternative, i) => (i === index ? previous : alternative)) };
}

export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case "posterConfirmed":
      return {
        ...initialState,
        mode: state.mode,
        phase: "account",
        venueId: action.venueId,
        poster: action.poster,
        noticeUrl: action.noticeUrl,
      };
    case "subscribed":
      return {
        ...state,
        phase: state.phase === "account" ? "origin" : state.phase,
        subscription: action.subscription,
      };
    case "accountSkipped":
      return { ...state, phase: "origin" };
    case "routeReady":
      return { ...state, phase: "navigate", origin: action.origin, route: action.route, stepIndex: 0 };
    case "stepChanged":
      return { ...state, stepIndex: clampStep(action.index, state.route) };
    case "routeSwitched": {
      const route = switchRoute(state.route, action.index);
      return route ? { ...state, route, stepIndex: 0 } : state;
    }
    case "modeChanged":
      return { ...state, mode: action.mode };
    case "originChangeRequested":
      return { ...state, phase: "origin", stepIndex: 0 };
    case "originBackRequested":
      return state.route ? { ...state, phase: "navigate", stepIndex: 0 } : { ...state, phase: "account" };
    case "arrived":
      return { ...state, phase: "arrived" };
    case "routeFinished":
      return state.route?.destination ? { ...state, phase: "route_complete" } : state;
    case "reset":
      return initialState;
  }
}
