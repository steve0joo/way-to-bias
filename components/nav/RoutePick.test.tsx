import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import routeJson from "@/mocks/route.gwanghwamun-kspo.json";
import criteriaJson from "@/mocks/route.criteria.json";
import type { Route } from "@/types/contracts";
import { RouteOverview } from "./RouteOverview";
import { RoutePick } from "./RoutePick";

const route = routeJson as Route;
const criteria = criteriaJson as Route;

afterEach(cleanup);

function routeItems() {
  return Array.from(screen.getByRole("list", { name: "Routes" }).children) as HTMLElement[];
}

function renderPick(shown: Route = route) {
  const handlers = { onSee: vi.fn(), onChangeOrigin: vi.fn(), onSwitchRoute: vi.fn() };
  render(<RoutePick route={shown} destinationEn="KSPO DOME" {...handlers} />);
  return handlers;
}

describe("RoutePick", () => {
  it("names the trip and asks the fan to pick a route", () => {
    renderPick();
    expect(screen.getByText(`${route.origin.label} to KSPO DOME`)).toBeTruthy();
    expect(screen.getByRole("heading", { level: 1, name: "Pick your route" })).toBeTruthy();
  });
  it("shows the followed route first with its time, transfers, walk and fare", () => {
    renderPick();
    const [current] = routeItems();
    expect(current.getAttribute("aria-current")).toBe("true");
    const card = within(current);
    expect(card.getByText("48 min")).toBeTruthy();
    expect(card.getByText("0 transfers")).toBeTruthy();
    expect(card.getByText("850 m walk")).toBeTruthy();
    expect(card.getByText("₩1,750")).toBeTruthy();
    expect(card.getByText("Line 5")).toBeTruthy();
    expect(card.getByTestId("line-5").style.color).toBeTruthy();
    expect(card.getByText("Line 5").parentElement?.style.backgroundColor).toBeTruthy();
  });
  it("leaves the fare out when the route has none", () => {
    renderPick({ ...route, summary: { ...route.summary, fareWon: undefined } });
    expect(screen.queryByText(/₩/)).toBeNull();
  });
  it("labels each route with the criteria it was picked for", () => {
    renderPick(criteria);
    const items = routeItems();
    expect(items).toHaveLength(1 + (criteria.alternatives?.length ?? 0));
    expect(within(items[0]).getAllByTestId("criterion").length).toBe(criteria.criteria?.length ?? 0);
  });
  it("switches to another route when the fan taps it", () => {
    const handlers = renderPick();
    const [, other] = routeItems();
    fireEvent.click(within(other).getByRole("button"));
    expect(handlers.onSwitchRoute).toHaveBeenCalledExactlyOnceWith(0);
  });
  it("goes on with See route and back to the start with Change start", () => {
    const handlers = renderPick();
    fireEvent.click(screen.getByRole("button", { name: "See route" }));
    fireEvent.click(screen.getByRole("button", { name: "Change start" }));
    expect(handlers.onSee).toHaveBeenCalledOnce();
    expect(handlers.onChangeOrigin).toHaveBeenCalledOnce();
  });
});

describe("RouteOverview", () => {
  function renderOverview() {
    const handlers = { onStart: vi.fn(), onBack: vi.fn() };
    render(<RouteOverview route={route} destinationEn="KSPO DOME" map={<div data-testid="map" />} {...handlers} />);
    return handlers;
  }
  it("shows the map, the total time and the fare by card", () => {
    renderOverview();
    expect(screen.getByTestId("map")).toBeTruthy();
    expect(screen.getByRole("heading", { level: 1, name: "48 min" })).toBeTruthy();
    expect(screen.getByText("₩1,750 by card")).toBeTruthy();
  });
  it("lists the legs from the start to the venue", () => {
    renderOverview();
    const legs = within(screen.getByRole("list", { name: "Route" })).getAllByRole("listitem");
    expect(legs.map((leg) => leg.querySelector("b")?.textContent)).toEqual([
      route.origin.label,
      "For Macheon 마천행",
      "Olympic Park, Exit 3",
      "KSPO DOME",
    ]);
    expect(within(legs[1]).getByText("17 stops to Olympic Park")).toBeTruthy();
  });
  it("starts the guide with Start and returns to the routes with Back", () => {
    const handlers = renderOverview();
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(handlers.onStart).toHaveBeenCalledOnce();
    expect(handlers.onBack).toHaveBeenCalledOnce();
  });
});
