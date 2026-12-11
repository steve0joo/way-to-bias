import { StrictMode, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import routeJson from "@/mocks/route.gwanghwamun-kspo.json";
import walkRouteJson from "@/mocks/route.walk.json";
import busRouteJson from "@/mocks/route.bus.json";
import criteriaRouteJson from "@/mocks/route.criteria.json";
import type { KoText, MoveMode, Route, SignCheckResult, SignCheckTarget } from "@/types/contracts";
import type { MapMe } from "@/components/map/KakaoMap";
import { distanceM } from "@/lib/geo/geo";
import { distanceLabel } from "./distance";
import { NavigateScreen } from "./NavigateScreen";
import { whyThisRoute } from "./RouteOverview";

type FitPadding = { top: number; right: number; bottom: number; left: number };
type MapProps = { anchors: unknown[]; currentAnchor: number; me: MapMe | null; fit?: "route"; fitPadding?: FitPadding };

const mapProps = vi.hoisted(() => ({ last: null as null | MapProps }));

vi.mock("@/components/map/KakaoMap", () => ({
  KakaoMap: (props: MapProps) => {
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

type View = "overview" | "guide";

function setup(
  stepIndex: number,
  mode: MoveMode = "gps",
  { view = "guide", followed = route }: { view?: View; followed?: Route } = {},
) {
  const handlers = { onStep: vi.fn(), onMode: vi.fn(), onArrived: vi.fn(), onChangeOrigin: vi.fn(), onSwitchRoute: vi.fn() };
  const screenWith = (shown: Route, i: number) => (
    <NavigateScreen route={shown} stepIndex={i} mode={mode} simSegmentSec={6} {...handlers} />
  );
  const utils = render(screenWith(followed, stepIndex));
  if (stepIndex === 0 && view === "guide") fireEvent.click(screen.getByRole("button", { name: "Guide me" }));
  return {
    ...handlers,
    root: utils.container.firstElementChild,
    rerenderAt: (i: number) => utils.rerender(screenWith(followed, i)),
    rerenderWith: (shown: Route, i: number) => utils.rerender(screenWith(shown, i)),
  };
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
  if (initialStep === 0) fireEvent.click(screen.getByRole("button", { name: "Guide me" }));
  return handlers;
}

function wait(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

function drawer(name: "Route" | "Step") {
  return screen.getByRole("region", { name });
}

function openDrawer(name: "Route" | "Step") {
  fireEvent.click(within(drawer(name)).getByRole("button", { name }));
}

function currentStepText() {
  const count = screen.getByRole("button", { name: "All steps" }).textContent?.match(/(\d+) \/ (\d+)/);
  return count ? `Step ${count[1]} of ${count[2]}` : null;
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
    const bottomChain: Element[] = [];
    for (let el = root?.lastElementChild; el; el = el.lastElementChild) bottomChain.push(el);
    expect(bottomChain).toContain(controls);
    expect(controls.closest(".overflow-y-auto")).toBeNull();
    expect(screen.getByRole("button", { name: "Back" }).closest("nav")).toBe(controls);
    expect(screen.getByRole("button", { name: "Next" }).closest("nav")).toBe(controls);
  });

  it("shows the current step out of the total with Back disabled on the first step", () => {
    setup(0);
    expect(currentStepText()).toBe("Step 1 of 10");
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

  it("keeps Ask someone and Try Simulated walk on one row, with Location is off describing the button", () => {
    setup(0);
    sendDenied();
    const ask = screen.getByRole("button", { name: "Ask someone" });
    const trySim = screen.getByRole("button", { name: "Try Simulated walk" });
    expect(trySim.parentElement).toBe(ask.parentElement);
    const describedBy = trySim.getAttribute("aria-describedby");
    expect(describedBy && document.getElementById(describedBy)?.textContent).toBe("Location is off");
  });

  it("shows Location is off when navigator.geolocation is missing", () => {
    Object.defineProperty(navigator, "geolocation", { value: undefined, configurable: true });
    setup(0);
    expect(screen.getByText("Location is off")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Try Simulated walk" })).toBeTruthy();
  });

  it("calls onChangeOrigin from Change in the overview", () => {
    const { onChangeOrigin } = setup(0, "gps", { view: "overview" });
    fireEvent.click(screen.getByRole("button", { name: "Change" }));
    expect(onChangeOrigin).toHaveBeenCalledExactlyOnceWith();
  });

  describe("Other routes", () => {
    it("shows the alternative routes in the overview and not in the guide", () => {
      setup(0, "gps", { view: "overview" });
      openDrawer("Route");
      expect(screen.getByRole("button", { name: /Bus/ })).toBeTruthy();
      fireEvent.click(screen.getByRole("button", { name: "Guide me" }));
      expect(screen.queryByRole("button", { name: /Bus/ })).toBeNull();
      expect(screen.queryByRole("list", { name: "Routes" })).toBeNull();
    });

    it("shows only the current route row when the route has no alternatives", () => {
      setup(0, "gps", { view: "overview", followed: walkRouteJson as Route });
      openDrawer("Route");
      const routes = screen.getByRole("list", { name: "Routes" });
      expect(within(routes).getAllByRole("listitem")).toHaveLength(1);
      expect(within(routes).queryByRole("button")).toBeNull();
    });

    it("shows only the current route row when the alternatives are empty", () => {
      setup(0, "gps", { view: "overview", followed: { ...route, alternatives: [] } });
      openDrawer("Route");
      const routes = screen.getByRole("list", { name: "Routes" });
      expect(within(routes).getAllByRole("listitem")).toHaveLength(1);
      expect(within(routes).queryByRole("button")).toBeNull();
    });

    it("switches to the bus route once from its row and stays in the overview", () => {
      const { onSwitchRoute } = setup(0, "gps", { view: "overview" });
      openDrawer("Route");
      fireEvent.click(screen.getByRole("button", { name: /Bus/ }));
      expect(onSwitchRoute).toHaveBeenCalledExactlyOnceWith(0);
      expect(screen.getByRole("button", { name: "Guide me" })).toBeTruthy();
      expect(screen.queryByRole("navigation", { name: "Steps" })).toBeNull();
    });

    it("does not switch the route from the current route row", () => {
      const { onSwitchRoute } = setup(0, "gps", { view: "overview" });
      openDrawer("Route");
      const current = within(screen.getByRole("list", { name: "Routes" })).getAllByRole("listitem")[0];
      expect(within(current).queryByRole("button")).toBeNull();
      fireEvent.click(current);
      expect(onSwitchRoute).not.toHaveBeenCalled();
    });
  });

  describe("overview and guide views", () => {
    it("opens the overview on step 0 and the guide on step 3", () => {
      setup(0, "gps", { view: "overview" });
      expect(screen.getByRole("button", { name: "Guide me" })).toBeTruthy();
      expect(screen.queryByRole("navigation", { name: "Steps" })).toBeNull();
      cleanup();
      setup(3, "gps", { view: "overview" });
      expect(screen.getByRole("navigation", { name: "Steps" })).toBeTruthy();
      expect(screen.queryByRole("button", { name: "Guide me" })).toBeNull();
    });

    it("does not advance on a GPS fix at s00 in the overview, and advances after Guide me", () => {
      const { onStep } = setup(0, "gps", { view: "overview" });
      sendFix(s00.lat, s00.lng, 10);
      expect(onStep).not.toHaveBeenCalled();
      fireEvent.click(screen.getByRole("button", { name: "Guide me" }));
      sendFix(s00.lat, s00.lng, 10);
      expect(onStep).toHaveBeenCalledExactlyOnceWith(1);
    });

    it("does not watch the position in the overview", () => {
      const geolocation = installGeolocation();
      setup(0, "gps", { view: "overview" });
      expect(geolocation.watchPosition).not.toHaveBeenCalled();
    });

    it("does not run the simulated walk in the overview", () => {
      vi.useFakeTimers();
      const { onStep } = setup(0, "sim", { view: "overview" });
      wait(30000);
      expect(onStep).not.toHaveBeenCalled();
    });

    it("passes the current time to the overview arrival estimate and keeps it fresh", () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-12-12T09:00:00+09:00"));
      setup(0, "gps", { view: "overview" });
      expect(route.summary.totalMinutes).toBe(48);
      expect(screen.getByRole("heading", { name: "Arrive 09:48" })).toBeTruthy();
      wait(10 * 60_000);
      expect(screen.getByRole("heading", { name: "Arrive 09:58" })).toBeTruthy();
    });

    it("returns to the overview with Close guide and back to the same step with Guide me", () => {
      setup(3);
      fireEvent.click(screen.getByRole("button", { name: "Close guide" }));
      expect(screen.getByRole("button", { name: "Guide me" })).toBeTruthy();
      expect(screen.queryByRole("navigation", { name: "Steps" })).toBeNull();
      fireEvent.click(screen.getByRole("button", { name: "Guide me" }));
      expect(screen.getByRole("heading", { level: 2, name: route.steps[3].titleEn })).toBeTruthy();
    });

    it("picks the sixth step from All steps", () => {
      const { onStep } = setup(2);
      fireEvent.click(screen.getByRole("button", { name: "All steps" }));
      const sheet = screen.getByRole("dialog", { name: "All steps" });
      fireEvent.click(within(sheet).getByRole("button", { name: /Board a train bound for/ }));
      expect(onStep).toHaveBeenCalledExactlyOnceWith(5);
    });

    it("fits the whole route on the overview map and follows the step on the guide map", () => {
      setup(0, "gps", { view: "overview" });
      expect(mapProps.last?.fit).toBe("route");
      fireEvent.click(screen.getByRole("button", { name: "Guide me" }));
      expect(mapProps.last?.fit).toBeUndefined();
    });

    it("keeps Step progress and the Steps navigation in the guide sheet, outside its scroll area", () => {
      setup(3);
      const sheet = screen.getByTestId("guide-sheet");
      const progress = within(sheet).getByRole("progressbar", { name: "Step progress" });
      const steps = within(sheet).getByRole("navigation", { name: "Steps" });
      expect(within(steps).getByRole("button", { name: "Back" })).toBeTruthy();
      expect(within(steps).getByRole("button", { name: "Next" })).toBeTruthy();
      expect(steps.closest(".overflow-y-auto")).toBeNull();
      expect(progress.closest(".overflow-y-auto")).toBeNull();
      expect(within(sheet).getByText(route.steps[3].instructionEn).closest(".overflow-y-auto")).toBeTruthy();
    });

    it("shows 1 / 7 and seven progress cells after switching to the bus route", () => {
      const { rerenderWith } = setup(3);
      rerenderWith(busRouteJson as Route, 0);
      expect(screen.getByRole("button", { name: "All steps" }).textContent).toContain("1 / 7");
      expect(screen.getByRole("progressbar", { name: "Step progress" }).getAttribute("aria-valuemax")).toBe("7");
    });

    it("announces the current step in one polite status region in the guide", () => {
      const { rerenderAt } = setup(3);
      const status = screen.getByRole("status");
      expect(status.getAttribute("aria-live")).toBe("polite");
      rerenderAt(4);
      expect(screen.getAllByRole("status")).toHaveLength(1);
      expect(screen.getByRole("status").textContent).toBe(`Step 5 of 10: ${route.steps[4].titleEn}`);
    });

    it("keeps one status region across views so Guide me announces the step", () => {
      setup(0, "gps", { view: "overview" });
      const status = screen.getByRole("status");
      expect(status.textContent).toBe("");
      fireEvent.click(screen.getByRole("button", { name: "Guide me" }));
      expect(screen.getByRole("status")).toBe(status);
      expect(status.textContent).toBe(`Step 1 of 10: ${route.steps[0].titleEn}`);
      fireEvent.click(screen.getByRole("button", { name: "Close guide" }));
      expect(screen.getByRole("status")).toBe(status);
      expect(status.textContent).toBe("");
    });

    it("contains overscroll in the guide sheet scroll area", () => {
      setup(3);
      const scroller = within(screen.getByTestId("guide-sheet")).getByText(route.steps[3].instructionEn).closest(".overflow-y-auto");
      expect(scroller?.classList.contains("overscroll-contain")).toBe(true);
    });

    it("puts the step instruction before the Location is off notice", () => {
      setup(0);
      sendDenied();
      const instruction = screen.getByText(route.steps[0].instructionEn);
      const notice = screen.getByText("Location is off");
      expect(instruction.compareDocumentPosition(notice) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it("restarts the simulated walk at the step start after Close guide and Guide me", () => {
      vi.useFakeTimers();
      setup(0, "sim");
      const start = mapProps.last?.me?.position;
      wait(2000);
      expect(mapProps.last?.me?.position).not.toEqual(start);
      fireEvent.click(screen.getByRole("button", { name: "Close guide" }));
      fireEvent.click(screen.getByRole("button", { name: "Guide me" }));
      expect(mapProps.last?.me?.position).toEqual(start);
    });
  });

  describe("drawers over the full map", () => {
    it("lays the map under the whole screen in both views", () => {
      const { root } = setup(0, "gps", { view: "overview" });
      expect(root?.classList.contains("relative")).toBe(true);
      expect(screen.getByTestId("kakao-map").parentElement?.classList.contains("inset-0")).toBe(true);
      fireEvent.click(screen.getByRole("button", { name: "Guide me" }));
      expect(screen.getByTestId("kakao-map").parentElement?.classList.contains("inset-0")).toBe(true);
    });

    it("isolates the map wrapper so the map layers stay under the drawers", () => {
      setup(0, "gps", { view: "overview" });
      expect(screen.getByTestId("kakao-map").parentElement?.classList.contains("isolate")).toBe(true);
      fireEvent.click(screen.getByRole("button", { name: "Guide me" }));
      expect(screen.getByTestId("kakao-map").parentElement?.classList.contains("isolate")).toBe(true);
    });

    it("previews Why this route in the collapsed Route drawer only", () => {
      const criteriaRoute = criteriaRouteJson as Route;
      const why = whyThisRoute(criteriaRoute, 1 + (criteriaRoute.alternatives?.length ?? 0));
      setup(0, "gps", { view: "overview", followed: criteriaRoute });
      const shown = () => within(drawer("Route")).queryAllByText("Why this route").filter((el) => !el.closest("[hidden]"));
      expect(shown()).toHaveLength(1);
      expect(within(shown()[0].parentElement as HTMLElement).getByText(why?.title ?? "")).toBeTruthy();
      openDrawer("Route");
      expect(within(drawer("Route")).getAllByText("Why this route")).toHaveLength(1);
    });

    it("shows no Why this route preview for a route without criteria", () => {
      setup(0, "gps", { view: "overview" });
      expect(within(drawer("Route")).queryByText("Why this route")).toBeNull();
    });

    it("opens the Route drawer collapsed and shows the route cards only while it is expanded", () => {
      setup(0, "gps", { view: "overview" });
      const handle = within(drawer("Route")).getByRole("button", { name: "Route" });
      expect(handle.getAttribute("aria-expanded")).toBe("false");
      expect(screen.getByRole("heading", { name: /^Arrive / })).toBeTruthy();
      expect(screen.queryByRole("list", { name: "Routes" })).toBeNull();
      openDrawer("Route");
      expect(handle.getAttribute("aria-expanded")).toBe("true");
      expect(screen.getByRole("list", { name: "Routes" })).toBeTruthy();
      openDrawer("Route");
      expect(screen.queryByRole("list", { name: "Routes" })).toBeNull();
    });

    it("shows the follow chips and Check a sign only while the Step drawer is expanded", () => {
      setup(4);
      const sign = route.steps[4].lookFor[0].ko;
      expect(screen.queryByRole("button", { name: "Check a sign" })).toBeNull();
      expect(within(drawer("Step")).getByText(sign).closest("[hidden]")).not.toBeNull();
      openDrawer("Step");
      expect(screen.getByRole("button", { name: "Check a sign" })).toBeTruthy();
      expect(within(drawer("Step")).getByText(sign).closest("[hidden]")).toBeNull();
      openDrawer("Step");
      expect(screen.queryByRole("button", { name: "Check a sign" })).toBeNull();
    });

    it("collapses the Step drawer when the step changes, and keeps it collapsed on return", () => {
      const { rerenderAt } = setup(3);
      openDrawer("Step");
      const expanded = () => within(drawer("Step")).getByRole("button", { name: "Step" }).getAttribute("aria-expanded");
      expect(expanded()).toBe("true");
      rerenderAt(4);
      expect(expanded()).toBe("false");
      rerenderAt(3);
      expect(expanded()).toBe("false");
    });

    it("shows Ask someone in the collapsed Step drawer and the Korean phrase full screen on press", () => {
      setup(3);
      const ask = within(drawer("Step")).getByRole("button", { name: "Ask someone" });
      fireEvent.click(ask);
      expect(within(screen.getByRole("dialog")).getByText(route.steps[3].staffPhrase.ko)).toBeTruthy();
    });

    it("shows the distance left to the step from the simulated position", () => {
      vi.useFakeTimers();
      setup(0, "sim");
      const left = `${distanceLabel(distanceM(route.path[0], route.steps[0].anchor))} left`;
      expect(within(drawer("Step")).getByText(left)).toBeTruthy();
    });

    it("shows no distance left when the position is not a finite number", () => {
      setup(3);
      sendFix(Number.NaN, Number.NaN, 12);
      expect(within(drawer("Step")).queryByText(/ left$/)).toBeNull();
    });

    it("shows no distance left without a position", () => {
      setup(3);
      expect(within(drawer("Step")).queryByText(/ left$/)).toBeNull();
    });

    it("passes the collapsed Route drawer height as the bottom map fit padding", () => {
      const observers: { callback: () => void; target: Element | null }[] = [];
      vi.stubGlobal(
        "ResizeObserver",
        class {
          entry: { callback: () => void; target: Element | null };
          constructor(callback: () => void) {
            this.entry = { callback, target: null };
            observers.push(this.entry);
          }
          observe(target: Element) {
            this.entry.target = target;
          }
          disconnect() {}
        },
      );
      setup(0, "gps", { view: "overview" });
      const section = drawer("Route");
      const observer = observers.find((entry) => entry.target === section);
      expect(observer).toBeTruthy();
      vi.spyOn(section, "getBoundingClientRect").mockReturnValue({ height: 240 } as DOMRect);
      act(() => observer?.callback());
      const padding = mapProps.last?.fitPadding;
      expect(padding?.bottom).toBeGreaterThanOrEqual(240);
      expect(padding?.top).toBeGreaterThan(0);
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
      openDrawer("Step");
      fireEvent.click(screen.getByRole("button", { name: "Check a sign" }));
      fireEvent.click(screen.getByRole("button", { name: "Give FOLLOW" }));
      expect(screen.getByTestId("sign-check-sheet")).toBeTruthy();
      expect(onStep).not.toHaveBeenCalled();
      fireEvent.click(screen.getByRole("button", { name: "Close sheet" }));
      expect(onStep).toHaveBeenCalledExactlyOnceWith(5);
    });

    it("does not move on close when the last sheet result is not FOLLOW", () => {
      const { onStep } = setupWalk(4, "sim");
      openDrawer("Step");
      fireEvent.click(screen.getByRole("button", { name: "Check a sign" }));
      fireEvent.click(screen.getByRole("button", { name: "Give FOLLOW" }));
      fireEvent.click(screen.getByRole("button", { name: "Give NOT_THIS_WAY" }));
      fireEvent.click(screen.getByRole("button", { name: "Close sheet" }));
      expect(screen.queryByTestId("sign-check-sheet")).toBeNull();
      expect(onStep).not.toHaveBeenCalled();
    });

    it("does not move on FOLLOW in GPS mode", () => {
      const { onStep } = setupWalk(4, "gps");
      openDrawer("Step");
      fireEvent.click(screen.getByRole("button", { name: "Check a sign" }));
      fireEvent.click(screen.getByRole("button", { name: "Give FOLLOW" }));
      fireEvent.click(screen.getByRole("button", { name: "Close sheet" }));
      expect(onStep).not.toHaveBeenCalled();
    });

    it("passes the step sign check target and staff phrase to the sheet from Check a sign", () => {
      setupWalk(4, "sim");
      expect(screen.queryByTestId("sign-check-sheet")).toBeNull();
      openDrawer("Step");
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
