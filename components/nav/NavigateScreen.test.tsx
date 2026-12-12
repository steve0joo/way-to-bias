import { StrictMode, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import routeJson from "@/mocks/route.gwanghwamun-kspo.json";
import type { KoText, MoveMode, Route, SignCheckResult, SignCheckTarget } from "@/types/contracts";
import type { MapMe } from "@/components/map/KakaoMap";
import { NavigateScreen } from "./NavigateScreen";

const mapProps = vi.hoisted(() => ({ last: null as null | { anchors: unknown[]; currentAnchor: number; me: MapMe | null; fit?: "route" } }));

vi.mock("@/components/map/KakaoMap", () => ({
  KakaoMap: (props: { anchors: unknown[]; currentAnchor: number; me: MapMe | null; fit?: "route" }) => {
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

function startGuide() {
  fireEvent.click(screen.getByRole("button", { name: "See route" }));
  fireEvent.click(screen.getByRole("button", { name: "Start" }));
}

function setup(stepIndex: number, mode: MoveMode = "gps", followed: Route = route, stage: "guide" | "pick" = "guide") {
  const handlers = { onStep: vi.fn(), onMode: vi.fn(), onArrived: vi.fn(), onChangeOrigin: vi.fn(), onSwitchRoute: vi.fn() };
  const screenAt = (i: number) => (
    <NavigateScreen route={followed} stepIndex={i} mode={mode} simSegmentSec={6} {...handlers} />
  );
  const utils = render(screenAt(stepIndex));
  if (stepIndex === 0 && stage === "guide") startGuide();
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
  if (initialStep === 0) startGuide();
  return handlers;
}

function wait(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

function currentStepText() {
  return screen.getByText(/^\d+ \/ 10$/).textContent;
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

const openMore = () => fireEvent.click(screen.getByRole("button", { name: "More" }));
const openCheckSign = () => {
  openMore();
  fireEvent.click(screen.getByRole("button", { name: "Check a sign" }));
};

describe("NavigateScreen", () => {
  it("fills the height its parent gives it instead of the whole viewport", () => {
    const { root } = setup(0);
    expect(root?.classList.contains("h-full")).toBe(true);
    expect(root?.classList.contains("h-dvh")).toBe(false);
  });

  it("opens on the route choice and starts the guide after the whole route", () => {
    setup(0, "gps", route, "pick");
    expect(screen.getByRole("heading", { level: 1, name: "Pick your route" })).toBeTruthy();
    expect(screen.queryByRole("navigation", { name: "Steps" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "See route" }));
    expect(screen.getByRole("heading", { level: 1, name: "48 min" })).toBeTruthy();
    expect(mapProps.last?.fit).toBe("route");
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    expect(screen.getByText("1 / 10")).toBeTruthy();
    expect(screen.getByRole("heading", { level: 1, name: route.steps[0].titleEn })).toBeTruthy();
  });

  it("goes back from the whole route to the route choice", () => {
    setup(0, "gps", route, "pick");
    fireEvent.click(screen.getByRole("button", { name: "See route" }));
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByRole("heading", { level: 1, name: "Pick your route" })).toBeTruthy();
  });

  it("opens straight on the guide when the fan is already past the first step", () => {
    setup(3);
    expect(screen.getByText("4 / 10")).toBeTruthy();
  });

  it("waits for the route overview before asking for GPS", () => {
    const geolocation = installGeolocation();
    setup(0, "gps", route, "pick");
    expect(geolocation.watchPosition).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "See route" }));
    expect(geolocation.watchPosition).toHaveBeenCalledOnce();
  });

  it("pins Back and Next at the bottom outside any scrolling area", () => {
    setup(0);
    const controls = screen.getByRole("navigation", { name: "Steps" });
    expect(controls.closest(".overflow-y-auto")).toBeNull();
    expect(screen.getByRole("button", { name: "Back" }).closest("nav")).toBe(controls);
    expect(screen.getByRole("button", { name: "Next" }).closest("nav")).toBe(controls);
  });

  it("lets the drawing fill the width and the room between the band and the step actions", () => {
    setup(3);
    const figure = screen.getByRole("figure");
    const sceneSlot = figure.parentElement as HTMLElement;
    expect(sceneSlot.classList).not.toContain("px-gutter-md");
    expect(sceneSlot.classList).toContain("flex-1");
    expect(sceneSlot.classList).not.toContain("shrink-0");
    const scroller = sceneSlot.parentElement as HTMLElement;
    expect(scroller.classList).not.toContain("pt-gutter-md");
    expect(scroller.classList).not.toContain("pb-gutter-md");
  });

  it("returns to the whole route with Back on the first step", () => {
    const { onStep } = setup(0);
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(onStep).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Start" })).toBeTruthy();
  });

  it("shows the drawing by default and the map when the fan asks for it", () => {
    setup(3);
    expect(screen.getByTestId("scene-art")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Map" }));
    expect(screen.queryByTestId("scene-art")).toBeNull();
  });

  it("opens the pay guide from How to pay on the transit card step with the route fare", () => {
    setup(2);
    fireEvent.click(screen.getByRole("button", { name: "How to pay" }));
    const guide = screen.getByRole("dialog", { name: "How to pay" });
    expect(within(guide).getByRole("tab", { name: "Which" }).getAttribute("aria-selected")).toBe("true");
    expect(within(guide).getByText("₩1,750")).toBeTruthy();
    fireEvent.click(within(guide).getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog", { name: "How to pay" })).toBeNull();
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

  it("does not show a location-off notice or a Try Simulated walk button when location is denied", () => {
    setup(0);
    sendDenied();
    expect(screen.queryByText("Location is off")).toBeNull();
    expect(screen.queryByRole("button", { name: "Try Simulated walk" })).toBeNull();
  });

  it("calls onChangeOrigin from Change start on the route choice", () => {
    const { onChangeOrigin } = setup(0, "gps", route, "pick");
    fireEvent.click(screen.getByRole("button", { name: "Change start" }));
    expect(onChangeOrigin).toHaveBeenCalledExactlyOnceWith();
  });

  it("returns to the route choice from Routes on any step and switches to the picked route", () => {
    const { onSwitchRoute } = setup(3);
    openMore();
    fireEvent.click(screen.getByRole("button", { name: "Routes" }));
    const radios = within(screen.getByRole("radiogroup", { name: "Routes" })).getAllByRole("radio");
    fireEvent.click(radios[1]);
    expect(onSwitchRoute).toHaveBeenCalledExactlyOnceWith(0);
  });

  it("returns from the route choice opened by Routes to the same step with Back", () => {
    const { onStep } = setup(3);
    openMore();
    fireEvent.click(screen.getByRole("button", { name: "Routes" }));
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByRole("button", { name: "More" })).toBeTruthy();
    expect(onStep).not.toHaveBeenCalled();
  });

  it("drops Back once another route is picked so the new route is seen before it starts", () => {
    const { onSwitchRoute } = setup(3);
    openMore();
    fireEvent.click(screen.getByRole("button", { name: "Routes" }));
    const radios = within(screen.getByRole("radiogroup", { name: "Routes" })).getAllByRole("radio");
    fireEvent.click(radios[1]);
    expect(onSwitchRoute).toHaveBeenCalledOnce();
    expect(screen.queryByRole("button", { name: "Back" })).toBeNull();
  });

  it("opens the signs again after coming back from the route choice", () => {
    setup(3);
    fireEvent.click(screen.getByRole("button", { name: "Hide signs" }));
    openMore();
    fireEvent.click(screen.getByRole("button", { name: "Routes" }));
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByRole("list", { name: "Signs to look for" })).toBeTruthy();
  });

  it("has no Back on the route choice before the guide starts", () => {
    setup(0, "gps", route, "pick");
    expect(screen.queryByRole("button", { name: "Back" })).toBeNull();
  });

  it("keeps the first route order on the route choice after switching", () => {
    const handlers = { onStep: vi.fn(), onMode: vi.fn(), onArrived: vi.fn(), onChangeOrigin: vi.fn(), onSwitchRoute: vi.fn() };
    const { rerender } = render(<NavigateScreen route={route} stepIndex={0} mode="gps" simSegmentSec={6} {...handlers} />);
    const original = screen.getAllByRole("radio").map((r) => r.closest("label")?.textContent);
    const previous: Route = { ...route };
    delete previous.alternatives;
    const [picked, ...others] = route.alternatives!;
    rerender(<NavigateScreen route={{ ...picked, alternatives: [previous, ...others] }} stepIndex={0} mode="gps" simSegmentSec={6} {...handlers} />);
    const radios = screen.getAllByRole("radio") as HTMLInputElement[];
    expect(radios.map((r) => r.closest("label")?.textContent)).toEqual(original);
    expect(radios.map((r) => r.checked)).toEqual(original.map((_, i) => i === 1));
  });

  it("switches to sim mode with the Simulated walk toggle", () => {
    const { onMode } = setup(0);
    openMore();
    fireEvent.click(screen.getByRole("switch", { name: "Simulated walk" }));
    expect(onMode).toHaveBeenCalledExactlyOnceWith("sim");
  });

  it("keeps the step actions to Ask staff and More, and tucks the trip tools into More", () => {
    setup(0);
    expect(screen.getByRole("button", { name: "Ask staff" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "More" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Routes" })).toBeNull();
    expect(screen.queryByRole("switch", { name: "Simulated walk" })).toBeNull();
    openMore();
    const sheet = screen.getByRole("dialog", { name: "Trip options" });
    expect(within(sheet).getByRole("button", { name: "Routes" })).toBeTruthy();
    expect(within(sheet).getByRole("switch", { name: "Simulated walk" })).toBeTruthy();
  });

  it("puts Simulated walk first in the trip options", () => {
    setup(0);
    openMore();
    const sheet = screen.getByRole("dialog", { name: "Trip options" });
    const walk = within(sheet).getByRole("switch", { name: "Simulated walk" });
    const routes = within(sheet).getByRole("button", { name: "Routes" });
    expect(walk.compareDocumentPosition(routes) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("offers Check a sign in the trip options only on a step with a sign check, and closes the options when chosen", () => {
    setup(4);
    expect(screen.queryByRole("button", { name: "Check a sign" })).toBeNull();
    openMore();
    const sheet = screen.getByRole("dialog", { name: "Trip options" });
    fireEvent.click(within(sheet).getByRole("button", { name: "Check a sign" }));
    expect(screen.queryByRole("dialog", { name: "Trip options" })).toBeNull();
    expect(screen.getByTestId("sign-check-sheet")).toBeTruthy();
    cleanup();
    setup(0);
    openMore();
    expect(within(screen.getByRole("dialog", { name: "Trip options" })).queryByRole("button", { name: "Check a sign" })).toBeNull();
  });

  it("shows More as a round three-dot icon button that keeps its name for screen readers", () => {
    setup(0);
    const more = screen.getByRole("button", { name: "More" });
    expect(more.textContent).toBe("");
    expect(more.querySelector("svg[aria-hidden='true']")).toBeTruthy();
    expect(more.getAttribute("aria-haspopup")).toBe("dialog");
    expect(more.className).toContain("size-touch");
  });

  it("draws Ask staff and More as tonal buttons with a soft fill and no outline", () => {
    setup(0);
    for (const name of ["Ask staff", "More"]) {
      const cls = screen.getByRole("button", { name }).className;
      expect(cls).toContain("bg-secondary-container");
      expect(cls.split(" ")).not.toContain("border");
    }
  });

  it("shows the walking fact as a label that is not shaped like a button", () => {
    setup(0);
    const fact = screen.getByText(/^About /);
    expect(fact.className).toContain("bg-secondary-container");
    expect(fact.className).not.toContain("bg-primary-container");
    expect(screen.getByRole("button", { name: "Ask staff" }).className).toContain("text-label-eyebrow");
    expect(fact.className).toContain("rounded-md");
    expect(fact.className).toContain("font-semibold");
    expect(fact.className).toContain("text-label-eyebrow");
  });

  it("insets the step actions by the same margin as Back and Next", () => {
    setup(0);
    const nav = screen.getByRole("navigation", { name: "Steps" });
    const foot = screen.getByText(/^About /).parentElement?.parentElement as HTMLElement;
    expect(nav.className).toContain("px-section");
    expect(foot.className).toContain("px-section");
  });

  it("puts the walking fact in the same row as Ask staff and More", () => {
    setup(0);
    const fact = screen.getByText(/^About /);
    const row = fact.parentElement as HTMLElement;
    expect(within(row).getByRole("button", { name: "Ask staff" })).toBeTruthy();
    expect(within(row).getByRole("button", { name: "More" })).toBeTruthy();
  });

  it("closes the options once Routes is chosen", () => {
    setup(0);
    openMore();
    fireEvent.click(screen.getByRole("button", { name: "Routes" }));
    expect(screen.queryByRole("dialog", { name: "Trip options" })).toBeNull();
  });

  it("closes the options and shows the map when Simulated walk is turned on", () => {
    setup(4);
    openMore();
    fireEvent.click(screen.getByRole("switch", { name: "Simulated walk" }));
    expect(screen.queryByRole("dialog", { name: "Trip options" })).toBeNull();
    expect(screen.getByRole("figure", { name: "Map" })).toBeTruthy();
  });

  it("switches the step view to the map when Simulated walk is turned on", () => {
    setup(4);
    fireEvent.click(screen.getByRole("button", { name: "You'll see" }));
    expect(screen.getByRole("figure", { name: "What you'll see" })).toBeTruthy();
    openMore();
    fireEvent.click(screen.getByRole("switch", { name: "Simulated walk" }));
    expect(screen.getByRole("figure", { name: "Map" })).toBeTruthy();
  });

  it("shows the map on every step while the walk is simulated", () => {
    setupWalk(4, "sim");
    expect(screen.getByRole("figure", { name: "Map" })).toBeTruthy();
  });

  it("shows Enable compass when the compass needs permission and requests it on press", () => {
    const requestPermission = vi.fn().mockResolvedValue("granted");
    vi.stubGlobal("DeviceOrientationEvent", { requestPermission });
    setup(0);
    expect(screen.queryByRole("button", { name: "Enable compass" })).toBeNull();
    openMore();
    fireEvent.click(screen.getByRole("button", { name: "Enable compass" }));
    expect(requestPermission).toHaveBeenCalledOnce();
    expect(screen.queryByRole("dialog", { name: "Trip options" })).toBeNull();
  });

  it("shows the GPS position on the route overview map before the walk starts", () => {
    setup(0, "gps", route, "pick");
    fireEvent.click(screen.getByRole("button", { name: "See route" }));
    expect(mapProps.last?.me).toBeNull();
    sendFix(37.5, 127.0, 12);
    expect(mapProps.last?.fit).toBe("route");
    expect(mapProps.last?.me).toEqual({ position: { lat: 37.5, lng: 127.0 }, accuracyM: 12, headingDeg: null });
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
      expect(currentStepText()).toBe("2 / 10");
      wait(6000);
      expect(currentStepText()).toBe("5 / 10");
      wait(30000);
      expect(currentStepText()).toBe("5 / 10");
    });

    it("moves from step 4 to step 5 with Next and pauses again at the board decision point", () => {
      const { onStep } = setupWalk(4, "sim");
      fireEvent.click(screen.getByRole("button", { name: "Next" }));
      expect(onStep).toHaveBeenCalledExactlyOnceWith(5);
      wait(30000);
      expect(currentStepText()).toBe("6 / 10");
      expect(onStep).toHaveBeenCalledOnce();
    });

    it("keeps the sheet open on FOLLOW and moves to the next step only when the sheet closes", () => {
      const { onStep } = setupWalk(4, "sim");
      openCheckSign();
      fireEvent.click(screen.getByRole("button", { name: "Give FOLLOW" }));
      expect(screen.getByTestId("sign-check-sheet")).toBeTruthy();
      expect(onStep).not.toHaveBeenCalled();
      fireEvent.click(screen.getByRole("button", { name: "Close sheet" }));
      expect(onStep).toHaveBeenCalledExactlyOnceWith(5);
    });

    it("does not move on close when the last sheet result is not FOLLOW", () => {
      const { onStep } = setupWalk(4, "sim");
      openCheckSign();
      fireEvent.click(screen.getByRole("button", { name: "Give FOLLOW" }));
      fireEvent.click(screen.getByRole("button", { name: "Give NOT_THIS_WAY" }));
      fireEvent.click(screen.getByRole("button", { name: "Close sheet" }));
      expect(screen.queryByTestId("sign-check-sheet")).toBeNull();
      expect(onStep).not.toHaveBeenCalled();
    });

    it("does not move on FOLLOW in GPS mode", () => {
      const { onStep } = setupWalk(4, "gps");
      openCheckSign();
      fireEvent.click(screen.getByRole("button", { name: "Give FOLLOW" }));
      fireEvent.click(screen.getByRole("button", { name: "Close sheet" }));
      expect(onStep).not.toHaveBeenCalled();
    });

    it("passes the step sign check target and staff phrase to the sheet from Check a sign", () => {
      setupWalk(4, "sim");
      expect(screen.queryByTestId("sign-check-sheet")).toBeNull();
      openCheckSign();
      expect(screen.getByTestId("sign-check-sheet")).toBeTruthy();
      expect(sheetProps.last?.open).toBe(true);
      expect(sheetProps.last?.target).toEqual(route.steps[4].signCheck);
      expect(sheetProps.last?.staffPhrase).toEqual(route.steps[4].staffPhrase);
    });

    it("calls onMode gps from the toggle and keeps the step", () => {
      const { onMode, onStep } = setupWalk(2, "sim");
      openMore();
      fireEvent.click(screen.getByRole("switch", { name: "Simulated walk" }));
      expect(onMode).toHaveBeenCalledExactlyOnceWith("gps");
      expect(onStep).not.toHaveBeenCalled();
      expect(currentStepText()).toBe("3 / 10");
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
