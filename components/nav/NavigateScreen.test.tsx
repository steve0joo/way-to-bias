import { StrictMode, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import routeJson from "@/mocks/route.gwanghwamun-kspo.json";
import walkRouteJson from "@/mocks/route.walk.json";
import type { KoText, MoveMode, Route, SignCheckResult, SignCheckTarget } from "@/types/contracts";
import type { MapMe } from "@/components/map/KakaoMap";
import { NavigateScreen } from "./NavigateScreen";

const mapProps = vi.hoisted(() => ({ last: null as null | { anchors: unknown[]; currentAnchor: number; me: MapMe | null } }));

vi.mock("@/components/map/KakaoMap", () => ({
  KakaoMap: (props: { anchors: unknown[]; currentAnchor: number; me: MapMe | null }) => {
    mapProps.last = props;
    return <div data-testid="kakao-map" />;
  },
}));

type SheetProps = {
  target: SignCheckTarget;
  staffPhrase: KoText;
  open: boolean;
  onClose(): void;
  onResult(r: SignCheckResult): void;
};

const sheetProps = vi.hoisted(() => ({ last: null as null | SheetProps }));

vi.mock("./SignCheckSheet", () => ({
  SignCheckSheet: (props: SheetProps) => {
    sheetProps.last = props;
    if (!props.open) return null;
    const result = (verdict: SignCheckResult["verdict"]) => ({ verdict, messageEn: "", readTexts: [], ignored: [] }) as unknown as SignCheckResult;
    return (
      <div data-testid="sign-check-sheet">
        <button onClick={() => props.onResult(result("FOLLOW"))}>Give FOLLOW</button>
        <button onClick={() => props.onResult(result("NOT_THIS_WAY"))}>Give NOT_THIS_WAY</button>
        <button onClick={() => props.onClose()}>Close sheet</button>
      </div>
    );
  },
}));

type Success = (p: GeolocationPosition) => void;
type Failure = (e: GeolocationPositionError) => void;

const route = routeJson as Route;
const s00 = route.steps[0].anchor;

let watchers: { success: Success; failure: Failure }[] = [];

function installGeolocation() {
  watchers = [];
  const geolocation = {
    watchPosition: vi.fn((success: Success, failure: Failure) => {
      watchers.push({ success, failure });
      return watchers.length;
    }),
    clearWatch: vi.fn(),
    getCurrentPosition: vi.fn(),
  };
  Object.defineProperty(navigator, "geolocation", { value: geolocation, configurable: true });
  return geolocation;
}

function sendFix(lat: number, lng: number, accuracy: number) {
  act(() => {
    watchers.at(-1)?.success({ coords: { latitude: lat, longitude: lng, accuracy }, timestamp: 0 } as unknown as GeolocationPosition);
  });
}

function sendDenied() {
  act(() => {
    watchers.at(-1)?.failure({ code: 1, message: "", PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 } as GeolocationPositionError);
  });
}

function setup(stepIndex: number, mode: MoveMode = "gps", followed: Route = route) {
  const handlers = { onStep: vi.fn(), onMode: vi.fn(), onArrived: vi.fn(), onChangeOrigin: vi.fn(), onSwitchRoute: vi.fn() };
  const screenAt = (i: number) => (
    <NavigateScreen route={followed} stepIndex={i} mode={mode} simSegmentSec={6} {...handlers} />
  );
  const utils = render(screenAt(stepIndex));
  return { ...handlers, root: utils.container.firstElementChild, rerenderAt: (i: number) => utils.rerender(screenAt(i)) };
}

function setupWalk(initialStep: number, mode: MoveMode) {
  const handlers = { onStep: vi.fn(), onMode: vi.fn(), onArrived: vi.fn(), onChangeOrigin: vi.fn(), onSwitchRoute: vi.fn() };
  function Walk() {
    const [stepIndex, setStepIndex] = useState(initialStep);
    return (
      <NavigateScreen
        route={route}
        stepIndex={stepIndex}
        mode={mode}
        simSegmentSec={6}
        {...handlers}
        onStep={(i) => {
          handlers.onStep(i);
          setStepIndex(i);
        }}
      />
    );
  }
  render(<Walk />);
  return handlers;
}

function wait(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

function currentStepText() {
  return screen.getByText(/^Step \d+ of 10$/).textContent;
}

beforeEach(() => {
  vi.stubGlobal("isSecureContext", true);
  installGeolocation();
  mapProps.last = null;
  sheetProps.last = null;
});

afterEach(() => {
  vi.useRealTimers();
  cleanup();
  Reflect.deleteProperty(navigator, "geolocation");
  vi.unstubAllGlobals();
});

describe("NavigateScreen", () => {
  it("fills the height its parent gives it instead of the whole viewport", () => {
    const { root } = setup(0);
    expect(root?.classList.contains("h-full")).toBe(true);
    expect(root?.classList.contains("h-dvh")).toBe(false);
  });

  it("pins Back and Next at the bottom outside the scrolling step panel", () => {
    const { root } = setup(0);
    const controls = screen.getByRole("navigation", { name: "Steps" });
    expect(root?.lastElementChild).toBe(controls);
    expect(controls.closest(".overflow-y-auto")).toBeNull();
    expect(screen.getByRole("button", { name: "Back" }).closest("nav")).toBe(controls);
    expect(screen.getByRole("button", { name: "Next" }).closest("nav")).toBe(controls);
  });

  it("shows the current step out of the total with Back disabled on the first step", () => {
    setup(0);
    expect(screen.getByText("Step 1 of 10")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Back" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("moves to the next step with Next", () => {
    const { onStep } = setup(0);
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(onStep).toHaveBeenCalledExactlyOnceWith(1);
  });

  it("moves to the previous step with Back", () => {
    const { onStep } = setup(3, "sim");
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(onStep).toHaveBeenCalledExactlyOnceWith(2);
  });

  it("advances the step when a GPS fix reaches the s00 anchor with accuracy 10", () => {
    const { onStep } = setup(0);
    sendFix(s00.lat, s00.lng, 10);
    expect(onStep).toHaveBeenCalledExactlyOnceWith(1);
  });

  it("does not advance the step when the GPS fix accuracy is 150", () => {
    const { onStep } = setup(0);
    sendFix(s00.lat, s00.lng, 150);
    expect(onStep).not.toHaveBeenCalled();
  });

  it("advances again without a new fix when Back returns to a step whose geofence holds the fix", () => {
    const { onStep, rerenderAt } = setup(1);
    sendFix(s00.lat, s00.lng, 10);
    expect(onStep).not.toHaveBeenCalled();
    rerenderAt(0);
    expect(onStep).toHaveBeenCalledExactlyOnceWith(1);
  });

  it("does not watch the position in sim mode", () => {
    const geolocation = installGeolocation();
    setup(0, "sim");
    expect(geolocation.watchPosition).not.toHaveBeenCalled();
  });

  it("calls onArrived once on the arrive step, even under StrictMode re-renders", () => {
    const handlers = { onStep: vi.fn(), onMode: vi.fn(), onArrived: vi.fn(), onChangeOrigin: vi.fn(), onSwitchRoute: vi.fn() };
    const tree = () => (
      <StrictMode>
        <NavigateScreen route={route} stepIndex={9} mode="gps" simSegmentSec={6} {...handlers} />
      </StrictMode>
    );
    const { rerender } = render(tree());
    rerender(tree());
    expect(route.steps[9].kind).toBe("arrive");
    expect(handlers.onArrived).toHaveBeenCalledOnce();
  });

  it("shows Location is off and Try Simulated walk when location permission is denied", () => {
    const { onMode } = setup(0);
    sendDenied();
    expect(screen.getByText("Location is off")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Try Simulated walk" }));
    expect(onMode).toHaveBeenCalledExactlyOnceWith("sim");
  });

  it("shows Location is off when navigator.geolocation is missing", () => {
    Object.defineProperty(navigator, "geolocation", { value: undefined, configurable: true });
    setup(0);
    expect(screen.getByText("Location is off")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Try Simulated walk" })).toBeTruthy();
  });

  it("calls onChangeOrigin from Change start", () => {
    const { onChangeOrigin } = setup(0);
    fireEvent.click(screen.getByRole("button", { name: "Change start" }));
    expect(onChangeOrigin).toHaveBeenCalledExactlyOnceWith();
  });

  describe("Other routes", () => {
    it("shows Other routes on every step when the route has alternatives", () => {
      const { rerenderAt } = setup(0);
      expect(screen.getByRole("button", { name: "Other routes" })).toBeTruthy();
      rerenderAt(5);
      expect(screen.getByRole("button", { name: "Other routes" })).toBeTruthy();
      rerenderAt(9);
      expect(screen.getByRole("button", { name: "Other routes" })).toBeTruthy();
    });

    it("hides Other routes when the route has no alternatives", () => {
      setup(0, "gps", walkRouteJson as Route);
      expect(screen.queryByRole("button", { name: "Other routes" })).toBeNull();
    });

    it("hides Other routes when the alternatives are empty", () => {
      setup(0, "gps", { ...route, alternatives: [] });
      expect(screen.queryByRole("button", { name: "Other routes" })).toBeNull();
    });

    it("opens the Other routes sheet and switches to the bus route once, closing the sheet", () => {
      const { onSwitchRoute } = setup(3);
      fireEvent.click(screen.getByRole("button", { name: "Other routes" }));
      const sheet = screen.getByRole("dialog", { name: "Other routes" });
      fireEvent.click(within(sheet).getByRole("button", { name: /Bus/ }));
      expect(onSwitchRoute).toHaveBeenCalledExactlyOnceWith(0);
      expect(screen.queryByRole("dialog", { name: "Other routes" })).toBeNull();
    });

    it("closes the sheet with Close without switching the route", () => {
      const { onSwitchRoute } = setup(3);
      fireEvent.click(screen.getByRole("button", { name: "Other routes" }));
      const sheet = screen.getByRole("dialog", { name: "Other routes" });
      fireEvent.click(within(sheet).getByRole("button", { name: "Close" }));
      expect(screen.queryByRole("dialog", { name: "Other routes" })).toBeNull();
      expect(onSwitchRoute).not.toHaveBeenCalled();
    });
  });

  it("switches to sim mode with the Simulated walk toggle", () => {
    const { onMode } = setup(0);
    fireEvent.click(screen.getByRole("switch", { name: "Simulated walk" }));
    expect(onMode).toHaveBeenCalledExactlyOnceWith("sim");
  });

  it("shows Enable compass when the compass needs permission and requests it on press", () => {
    const requestPermission = vi.fn().mockResolvedValue("granted");
    vi.stubGlobal("DeviceOrientationEvent", { requestPermission });
    setup(0);
    fireEvent.click(screen.getByRole("button", { name: "Enable compass" }));
    expect(requestPermission).toHaveBeenCalledOnce();
  });

  it("passes the step anchors, the current step and the GPS fix to the map", () => {
    setup(2);
    expect(mapProps.last?.anchors).toEqual(route.steps.map((s) => s.anchor));
    expect(mapProps.last?.currentAnchor).toBe(2);
    expect(mapProps.last?.me).toBeNull();
    sendFix(37.5, 127.0, 12);
    expect(mapProps.last?.me).toEqual({ position: { lat: 37.5, lng: 127.0 }, accuracyM: 12, headingDeg: null });
  });

  describe("Simulated walk", () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    it("walks from step 0 to step 1 after one segment and pauses at the step 4 sign check", () => {
      setupWalk(0, "sim");
      wait(6000);
      expect(currentStepText()).toBe("Step 2 of 10");
      wait(6000);
      expect(currentStepText()).toBe("Step 5 of 10");
      wait(30000);
      expect(currentStepText()).toBe("Step 5 of 10");
    });

    it("moves from step 4 to step 5 with Next and pauses again at the board decision point", () => {
      const { onStep } = setupWalk(4, "sim");
      fireEvent.click(screen.getByRole("button", { name: "Next" }));
      expect(onStep).toHaveBeenCalledExactlyOnceWith(5);
      wait(30000);
      expect(currentStepText()).toBe("Step 6 of 10");
      expect(onStep).toHaveBeenCalledOnce();
    });

    it("keeps the sheet open on FOLLOW and moves to the next step only when the sheet closes", () => {
      const { onStep } = setupWalk(4, "sim");
      fireEvent.click(screen.getByRole("button", { name: "Check a sign" }));
      fireEvent.click(screen.getByRole("button", { name: "Give FOLLOW" }));
      expect(screen.getByTestId("sign-check-sheet")).toBeTruthy();
      expect(onStep).not.toHaveBeenCalled();
      fireEvent.click(screen.getByRole("button", { name: "Close sheet" }));
      expect(onStep).toHaveBeenCalledExactlyOnceWith(5);
    });

    it("does not move on close when the last sheet result is not FOLLOW", () => {
      const { onStep } = setupWalk(4, "sim");
      fireEvent.click(screen.getByRole("button", { name: "Check a sign" }));
      fireEvent.click(screen.getByRole("button", { name: "Give FOLLOW" }));
      fireEvent.click(screen.getByRole("button", { name: "Give NOT_THIS_WAY" }));
      fireEvent.click(screen.getByRole("button", { name: "Close sheet" }));
      expect(screen.queryByTestId("sign-check-sheet")).toBeNull();
      expect(onStep).not.toHaveBeenCalled();
    });

    it("does not move on FOLLOW in GPS mode", () => {
      const { onStep } = setupWalk(4, "gps");
      fireEvent.click(screen.getByRole("button", { name: "Check a sign" }));
      fireEvent.click(screen.getByRole("button", { name: "Give FOLLOW" }));
      fireEvent.click(screen.getByRole("button", { name: "Close sheet" }));
      expect(onStep).not.toHaveBeenCalled();
    });

    it("passes the step sign check target and staff phrase to the sheet from Check a sign", () => {
      setupWalk(4, "sim");
      expect(screen.queryByTestId("sign-check-sheet")).toBeNull();
      fireEvent.click(screen.getByRole("button", { name: "Check a sign" }));
      expect(screen.getByTestId("sign-check-sheet")).toBeTruthy();
      expect(sheetProps.last?.open).toBe(true);
      expect(sheetProps.last?.target).toEqual(route.steps[4].signCheck);
      expect(sheetProps.last?.staffPhrase).toEqual(route.steps[4].staffPhrase);
    });

    it("calls onMode gps from the toggle and keeps the step", () => {
      const { onMode, onStep } = setupWalk(2, "sim");
      fireEvent.click(screen.getByRole("switch", { name: "Simulated walk" }));
      expect(onMode).toHaveBeenCalledExactlyOnceWith("gps");
      expect(onStep).not.toHaveBeenCalled();
      expect(currentStepText()).toBe("Step 3 of 10");
    });

    it("shows the simulated position on the map with no accuracy", () => {
      setupWalk(0, "sim");
      expect(mapProps.last?.me?.accuracyM).toBeNull();
      expect(mapProps.last?.me?.position).toEqual(route.path[0]);
      wait(3000);
      expect(mapProps.last?.me?.accuracyM).toBeNull();
      expect(mapProps.last?.me?.position).not.toEqual(route.path[0]);
      expect(mapProps.last?.me?.headingDeg).not.toBeNull();
    });
  });
});
