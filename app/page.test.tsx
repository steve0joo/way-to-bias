import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { AlertBannerProps } from "@/components/alerts/AlertBanner";
import type { ArrivalScreenProps } from "@/components/arrival/ArrivalScreen";
import type { NavigateScreenProps } from "@/components/nav/NavigateScreen";
import type { OriginScreenProps } from "@/components/nav/OriginScreen";
import type { AccountScreenProps } from "@/components/prep/AccountScreen";
import type { PosterScreenProps } from "@/components/prep/PosterScreen";
import posterMock from "@/mocks/poster.matched.json";
import routeMock from "@/mocks/route.gwanghwamun-kspo.json";
import type { PosterReadResult, Route, Subscription } from "@/types/contracts";
import { TAB_KEY, saveState } from "@/lib/state/storage";
import { getVenue } from "@/lib/venues";
import Home from "./page";

const poster = posterMock as PosterReadResult;
const route = routeMock as Route;
const subscription: Subscription = {
  userId: null,
  handle: "NOVA9_official",
  displayName: "NOVA9",
  venueId: "kspo-dome",
  subscribedAt: "2026-12-12T09:00:00.000Z",
};
const noticeUrl = "https://nol.yanolja.com/ticket/products/26007138";

vi.mock("@/components/prep/PosterScreen", () => ({
  PosterScreen: ({ onConfirmed }: PosterScreenProps) => (
    <section>
      <h1>Poster</h1>
      <button onClick={() => onConfirmed("kspo-dome", poster)}>confirm</button>
      <button onClick={() => onConfirmed("kspo-dome", poster, noticeUrl)}>confirm with link</button>
    </section>
  ),
}));

vi.mock("@/components/prep/AccountScreen", () => ({
  AccountScreen: ({ query, onSubscribed, onSkip }: AccountScreenProps) => (
    <section>
      <h1>Account</h1>
      <p>query {query}</p>
      <button onClick={() => onSubscribed(subscription)}>subscribe</button>
      <button onClick={() => onSkip()}>skip</button>
    </section>
  ),
}));

vi.mock("@/components/nav/OriginScreen", () => ({
  OriginScreen: ({ onRoute }: OriginScreenProps) => (
    <section>
      <h1>Origin</h1>
      <button onClick={() => onRoute(route.origin, route)}>route</button>
    </section>
  ),
}));

vi.mock("@/components/nav/NavigateScreen", () => ({
  NavigateScreen: ({ route: followed, stepIndex, simSegmentSec, onArrived, onChangeOrigin, onSwitchRoute }: NavigateScreenProps) => (
    <section>
      <h1>Navigate</h1>
      <p>simSegmentSec {simSegmentSec}</p>
      <p>
        Step {stepIndex + 1} of {followed.steps.length}
      </p>
      <button onClick={() => onArrived()}>arrived</button>
      <button onClick={() => onChangeOrigin()}>change origin</button>
      <button onClick={() => onSwitchRoute(0)}>switch route 0</button>
    </section>
  ),
}));

vi.mock("@/components/arrival/ArrivalScreen", () => ({
  ArrivalScreen: ({ subscription: sub, noticeUrl: link, onSubscribed }: ArrivalScreenProps) => (
    <section>
      <h1>Arrival</h1>
      <p>subscription @{sub?.handle}</p>
      <p>noticeUrl {link}</p>
      <button onClick={() => onSubscribed(subscription)}>subscribe on arrival</button>
    </section>
  ),
}));

vi.mock("@/components/alerts/AlertBanner", () => ({
  AlertBanner: ({ subscription: sub, pollSeconds }: AlertBannerProps) => (
    <aside>
      AlertBanner @{sub?.handle} pollSeconds {pollSeconds}
    </aside>
  ),
}));

let pageScroll: ReturnType<typeof vi.spyOn<Window, "scrollTo">>;

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  pageScroll = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  pageScroll.mockRestore();
});

async function goTo(...buttons: string[]) {
  render(<Home />);
  await screen.findByRole("heading", { name: "Poster" });
  for (const name of buttons) fireEvent.click(screen.getByRole("button", { name }));
}

function isBefore(a: HTMLElement, b: HTMLElement) {
  return Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
}

describe("Home app shell", () => {
  it("shows the poster screen first under the app header", async () => {
    render(<Home />);
    expect(await screen.findByRole("heading", { name: "Poster" })).toBeTruthy();
    expect(screen.getByText("Way to My Bias")).toBeTruthy();
  });

  it("confirm shows the account screen with the poster's account query", async () => {
    await goTo("confirm");
    expect(screen.getByRole("heading", { name: "Account" })).toBeTruthy();
    expect(screen.getByText("query NOVA9")).toBeTruthy();
  });

  it("skip shows the origin screen", async () => {
    await goTo("confirm", "skip");
    expect(screen.getByRole("heading", { name: "Origin" })).toBeTruthy();
  });

  it("route shows the navigate screen with a 6 second sim segment", async () => {
    await goTo("confirm", "skip", "route");
    expect(screen.getByRole("heading", { name: "Navigate" })).toBeTruthy();
    expect(screen.getByText("simSegmentSec 6")).toBeTruthy();
  });

  it("arrived shows the arrival screen", async () => {
    await goTo("confirm", "skip", "route", "arrived");
    expect(screen.getByRole("heading", { name: "Arrival" })).toBeTruthy();
  });

  it("leaves the arrival greeting to the chat instead of a band on top", async () => {
    await goTo("confirm", "skip", "route", "arrived");
    expect(screen.queryByRole("heading", { name: `You're at ${getVenue("kspo-dome")?.name.en}` })).toBeNull();
    expect(screen.queryByText("Arrived")).toBeNull();
  });

  it("passes the notice link from the poster screen and the subscription to the arrival screen", async () => {
    await goTo("confirm with link", "subscribe", "route", "arrived");
    expect(screen.getByText(`noticeUrl ${noticeUrl}`)).toBeTruthy();
    expect(screen.getByText("subscription @NOVA9_official")).toBeTruthy();
  });

  it("keeps the arrival screen after rendering again in the same tab", async () => {
    await goTo("confirm", "skip", "route", "arrived");
    cleanup();
    render(<Home />);
    expect(await screen.findByRole("heading", { name: "Arrival" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Poster" })).toBeNull();
  });

  it("starts from the poster screen in a new tab and keeps only the presenter settings", async () => {
    await goTo("confirm", "subscribe", "route", "arrived");
    localStorage.setItem("choiae.fan.v2:nova9", "{}");
    localStorage.setItem("choiae.demo.v1", JSON.stringify({ simSegmentSec: 12, alertPollSec: 30 }));
    cleanup();
    sessionStorage.clear();
    render(<Home />);
    expect(await screen.findByRole("heading", { name: "Poster" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Arrival" })).toBeNull();
    expect(screen.queryByText(/AlertBanner/)).toBeNull();
    expect(localStorage.getItem("choiae.fan.v2:nova9")).toBeNull();
    expect(JSON.parse(localStorage.getItem("choiae.demo.v1") ?? "null")).toEqual({ simSegmentSec: 12, alertPollSec: 30 });
  });

  it("shows no AlertBanner before subscribing and pins it on top with 60 second polling after", async () => {
    await goTo("confirm");
    expect(screen.queryByText(/AlertBanner/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "subscribe" }));
    const banner = screen.getByText("AlertBanner @NOVA9_official pollSeconds 60");
    const origin = screen.getByRole("heading", { name: "Origin" });
    expect(isBefore(screen.getByText("Way to My Bias"), banner)).toBe(true);
    expect(isBefore(banner, origin)).toBe(true);
  });

  it("subscribing on the arrival screen after skipping keeps arrival and adds the AlertBanner", async () => {
    await goTo("confirm", "skip", "route", "arrived");
    expect(screen.queryByText(/AlertBanner/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "subscribe on arrival" }));
    expect(screen.getByRole("heading", { name: "Arrival" })).toBeTruthy();
    expect(screen.getByText("AlertBanner @NOVA9_official pollSeconds 60")).toBeTruthy();
  });

  it("switch route 0 follows the bus route from its first step and switching again returns to the subway route", async () => {
    sessionStorage.setItem(TAB_KEY, "true");
    saveState(localStorage, { phase: "navigate", venueId: "kspo-dome", origin: route.origin, route, stepIndex: 2, mode: "gps" });
    render(<Home />);
    expect(await screen.findByText("Step 3 of 10")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "switch route 0" }));
    expect(screen.getByText("Step 1 of 7")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "switch route 0" }));
    expect(screen.getByText("Step 1 of 10")).toBeTruthy();
  });

  it("change origin goes back to the origin screen", async () => {
    await goTo("confirm", "skip", "route", "change origin");
    expect(screen.getByRole("heading", { name: "Origin" })).toBeTruthy();
  });

  it("fits the navigate screen into the viewport under the header without page margins", async () => {
    await goTo("confirm", "skip", "route");
    const main = screen.getByRole("main");
    expect(main.parentElement?.classList.contains("h-(--frame-height)")).toBe(true);
    expect(main.classList.contains("flex-1")).toBe(true);
    expect(main.classList.contains("min-h-0")).toBe(true);
    expect(main.classList.contains("px-page-margin")).toBe(false);
  });

  it("fits the arrival chat into the viewport so its composer sits at the bottom", async () => {
    await goTo("confirm", "skip", "route", "arrived");
    const main = screen.getByRole("main");
    expect(main.parentElement?.classList.contains("h-(--frame-height)")).toBe(true);
    expect(main.classList.contains("min-h-0")).toBe(true);
  });

  it("starts every page at the top", async () => {
    await goTo();
    pageScroll.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "confirm" }));
    await screen.findByRole("heading", { name: "Account" });
    expect(pageScroll).toHaveBeenCalledWith({ top: 0, behavior: "instant" });
    pageScroll.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "skip" }));
    await screen.findByRole("heading", { name: "Origin" });
    expect(pageScroll).toHaveBeenCalledWith({ top: 0, behavior: "instant" });
  });

  it("keeps page margins and page scrolling on the other screens", async () => {
    await goTo("confirm", "skip");
    const main = screen.getByRole("main");
    expect(main.parentElement?.classList.contains("h-(--frame-height)")).toBe(false);
    expect(main.classList.contains("px-page-margin")).toBe(true);
  });
});

describe("Home presenter menu", () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
  afterEach(() => vi.useRealTimers());

  function pressLogo(ms: number, end: "pointerUp" | "pointerCancel" = "pointerUp") {
    const logo = screen.getByText("Way to My Bias");
    fireEvent.pointerDown(logo);
    act(() => {
      vi.advanceTimersByTime(ms);
    });
    fireEvent[end](logo);
  }

  it("opens the presenter menu after pressing the logo for 600ms", async () => {
    await goTo();
    pressLogo(600);
    expect(screen.getByRole("dialog", { name: "Presenter menu" })).toBeTruthy();
  });

  it("does not open the presenter menu when the logo is released after 200ms", async () => {
    await goTo();
    pressLogo(200);
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.queryByRole("dialog", { name: "Presenter menu" })).toBeNull();
  });

  it("does not open the presenter menu when pointercancel arrives while pressing", async () => {
    await goTo();
    const logo = screen.getByText("Way to My Bias");
    fireEvent.pointerDown(logo);
    act(() => {
      vi.advanceTimersByTime(300);
    });
    fireEvent.pointerCancel(logo);
    act(() => {
      vi.advanceTimersByTime(600);
    });
    expect(screen.queryByRole("dialog", { name: "Presenter menu" })).toBeNull();
  });

  it("Reset goes back to the poster screen and clears the saved app state", async () => {
    await goTo("confirm", "skip");
    expect(JSON.parse(localStorage.getItem("choiae.state.v1") ?? "{}").venueId).toBe("kspo-dome");
    localStorage.setItem("choiae.alerts.seen", "[\"1\"]");
    pressLogo(600);
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(screen.getByRole("heading", { name: "Poster" })).toBeTruthy();
    expect(localStorage.getItem("choiae.alerts.seen")).toBeNull();
    expect(JSON.parse(localStorage.getItem("choiae.state.v1") ?? "{}")).toEqual({ phase: "poster", stepIndex: 0, mode: "gps" });
  });

  it("choosing 30 s sets the AlertBanner pollSeconds to 30", async () => {
    await goTo("confirm", "subscribe");
    expect(screen.getByText("AlertBanner @NOVA9_official pollSeconds 60")).toBeTruthy();
    pressLogo(600);
    fireEvent.click(screen.getByRole("button", { name: "30 s" }));
    expect(screen.getByText("AlertBanner @NOVA9_official pollSeconds 30")).toBeTruthy();
  });
});
