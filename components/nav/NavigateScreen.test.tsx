import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import routeJson from "@/mocks/route.gwanghwamun-kspo.json";
import type { MoveMode, Route } from "@/types/contracts";
import type { MapMe } from "@/components/map/KakaoMap";
import { NavigateScreen } from "./NavigateScreen";

const mapProps = vi.hoisted(() => ({ last: null as null | { anchors: unknown[]; currentAnchor: number; me: MapMe | null } }));

vi.mock("@/components/map/KakaoMap", () => ({
  KakaoMap: (props: { anchors: unknown[]; currentAnchor: number; me: MapMe | null }) => {
    mapProps.last = props;
    return <div data-testid="kakao-map" />;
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

function setup(stepIndex: number, mode: MoveMode = "gps") {
  const handlers = { onStep: vi.fn(), onMode: vi.fn(), onArrived: vi.fn(), onChangeOrigin: vi.fn() };
  const screenAt = (i: number) => (
    <NavigateScreen route={route} stepIndex={i} mode={mode} simSegmentSec={6} {...handlers} />
  );
  const utils = render(screenAt(stepIndex));
  return { ...handlers, root: utils.container.firstElementChild, rerenderAt: (i: number) => utils.rerender(screenAt(i)) };
}

beforeEach(() => {
  vi.stubGlobal("isSecureContext", true);
  installGeolocation();
  mapProps.last = null;
});

afterEach(() => {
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
    const handlers = { onStep: vi.fn(), onMode: vi.fn(), onArrived: vi.fn(), onChangeOrigin: vi.fn() };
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
});
