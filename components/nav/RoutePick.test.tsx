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
  return screen.getAllByRole("radio").map((radio) => radio.closest("label") as HTMLElement);
}

function renderPick(shown: Route = route) {
  const handlers = { onSee: vi.fn(), onChangeOrigin: vi.fn(), onSwitchRoute: vi.fn() };
  render(<RoutePick route={shown} destinationEn="KSPO DOME" {...handlers} />);
  return handlers;
}

describe("RoutePick", () => {
  it("names the trip and asks the fan to pick a route", () => {
    renderPick();
    const heading = screen.getByRole("heading", { level: 1, name: "Pick your route" });
    const trip = screen.getByRole("list", { name: "Trip" });
    expect(heading.compareDocumentPosition(trip) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const [from, to] = within(trip).getAllByRole("listitem");
    expect(from.textContent).toBe(`From${route.origin.label}`);
    expect(to.textContent).toBe("ToKSPO DOME");
    expect(within(from).getByText("From").className).toContain("sr-only");
    expect(within(from).getByText(route.origin.label).className).not.toContain("truncate");
    const change = screen.getByRole("button", { name: "Change start" });
    expect(change.getAttribute("data-variant")).toBe("outline");
  });
  it("shows the followed route first with its time, transfers, walk and fare", () => {
    renderPick();
    expect(screen.getByRole("radiogroup", { name: "Routes" })).toBeTruthy();
    const [current] = routeItems();
    expect((within(current).getByRole("radio") as HTMLInputElement).checked).toBe(true);
    const card = within(current);
    expect(card.getByText("48 min")).toBeTruthy();
    expect(card.getByText("0 transfers")).toBeTruthy();
    expect(card.getByText("850 m walk")).toBeTruthy();
    expect(card.getByText("₩1,750")).toBeTruthy();
    expect(card.getByText("Line 5")).toBeTruthy();
    expect(card.getByTestId("line-5").style.backgroundColor).toBeTruthy();
    expect(card.getByText("Line 5")).toBeTruthy();
    expect(card.getByText("3 min")).toBeTruthy();
    expect(card.getByText("7 min")).toBeTruthy();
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
    fireEvent.click(within(other).getByRole("radio"));
    expect(handlers.onSwitchRoute).toHaveBeenCalledExactlyOnceWith(0);
  });

  it("keeps the routes in the order they were first shown and highlights the picked one in place", () => {
    const first = criteria.alternatives![0];
    const restOfFirst: Route = { ...criteria };
    delete restOfFirst.alternatives;
    const switched: Route = { ...first, alternatives: [restOfFirst, ...criteria.alternatives!.slice(1)] };
    const order = [criteria.id, ...criteria.alternatives!.map((a) => a.id)];
    const handlers = { onSee: vi.fn(), onChangeOrigin: vi.fn(), onSwitchRoute: vi.fn() };
    render(<RoutePick route={switched} order={order} destinationEn="KSPO DOME" {...handlers} />);
    const items = routeItems();
    const radios = items.map((item) => within(item).getByRole("radio") as HTMLInputElement);
    expect(radios.map((r) => r.checked)).toEqual(order.map((_, i) => i === 1));
    expect(items[1].getAttribute("data-state")).toBe("checked");
    expect(items[0].getAttribute("data-state")).toBe("unchecked");
    fireEvent.click(radios[0]);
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

  it("tells the bus apart from the train on the highlighted dark card", () => {
    const bus = route.alternatives!.find((r) => r.steps.some((step) => step.kind.startsWith("bus")));
    expect(bus).toBeTruthy();
    if (!bus) return;
    renderPick({ ...bus, alternatives: [] });
    const [current] = routeItems();
    const busChip = within(current).getByTestId("leg-bus");
    expect(busChip.className).toContain("bg-band-accent");
    expect(busChip.querySelector('[data-icon="bus"]')).not.toBeNull();
    expect(current.querySelector('[data-leg="bus"]')?.className).toContain("bg-band-accent");
  });

  it("draws each leg as long as it takes, with the line colour on the train", () => {
    renderPick();
    const [current] = routeItems();
    const segments = Array.from(within(current).getByTestId("leg-bar").children) as HTMLElement[];
    expect(segments.map((s) => Number(s.style.flexGrow))).toEqual([3, 38, 7]);
    expect(segments[1].style.backgroundColor).toBeTruthy();
  });

  it("lists every leg in full so names never get cut", () => {
    renderPick();
    const [current] = routeItems();
    const legs = within(current).getByRole("list", { name: "Legs" });
    const spoken = (li: HTMLElement) => {
      const copy = li.cloneNode(true) as HTMLElement;
      copy.querySelectorAll('[aria-hidden="true"]').forEach((node) => node.remove());
      return copy.textContent;
    };
    expect(within(legs).getAllByRole("listitem").map(spoken)).toEqual(["3 min", "Line 5", "7 min"]);
    expect(within(legs).getByText("Line 5").className).not.toContain("truncate");
    const chip = within(legs).getByTestId("leg-subway");
    expect(chip.style.borderColor).toBeTruthy();
    expect(chip.className).toContain("bg-surface");
  });
});
