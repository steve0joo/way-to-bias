import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { Route } from "@/types/contracts";
import routeMock from "@/mocks/route.gwanghwamun-kspo.json";
import busRouteMock from "@/mocks/route.bus.json";
import walkRouteMock from "@/mocks/route.walk.json";
import criteriaRouteMock from "@/mocks/route.criteria.json";
import transferRouteMock from "@/mocks/route.transfer.json";
import {
  CRITERION_LABELS,
  RouteOverview,
  RouteOverviewBody,
  RouteOverviewPeek,
  clockLabel,
  routeLegs,
  timeRangeLabel,
  whyThisRoute,
} from "./RouteOverview";

const route = routeMock as Route;
const walkRoute = walkRouteMock as Route;
const busRoute = busRouteMock as Route;
const criteriaRoute = criteriaRouteMock as Route;
const transferRoute = transferRouteMock as Route;
const nowMs = Date.UTC(2026, 11, 12, 6, 40);

function renderOverview(followed: Route = route) {
  const onGuide = vi.fn();
  const onChangeOrigin = vi.fn();
  const onSwitchRoute = vi.fn();
  render(
    <RouteOverview
      route={followed}
      nowMs={nowMs}
      onGuide={onGuide}
      onChangeOrigin={onChangeOrigin}
      onSwitchRoute={onSwitchRoute}
    />,
  );
  return { onGuide, onChangeOrigin, onSwitchRoute };
}

function rows() {
  return within(screen.getByRole("list", { name: "Routes" })).getAllByRole("listitem");
}

afterEach(cleanup);

describe("clockLabel", () => {
  it("shows the time in Seoul", () => {
    expect(clockLabel(Date.UTC(2026, 11, 12, 7, 15))).toBe("16:15");
  });

  it("uses the 24-hour clock across midnight", () => {
    expect(clockLabel(Date.UTC(2026, 11, 12, 15, 15))).toBe("00:15");
  });

  it("drops the seconds instead of rounding up", () => {
    expect(clockLabel(Date.UTC(2026, 11, 12, 7, 15, 59))).toBe("16:15");
  });
});

describe("timeRangeLabel", () => {
  it("joins now and the arrival time with a spaced en dash", () => {
    expect(timeRangeLabel(Date.UTC(2026, 11, 11, 19, 30), 22)).toBe("04:30 – 04:52");
  });

  it("crosses midnight on the 24-hour clock", () => {
    expect(timeRangeLabel(Date.UTC(2026, 11, 12, 14, 50), 25)).toBe("23:50 – 00:15");
  });
});

describe("CRITERION_LABELS", () => {
  it("names each criterion in English", () => {
    expect(CRITERION_LABELS).toEqual({
      fastest: "Fastest",
      fewest_transfers: "Fewest transfers",
      least_walking: "Least walking",
    });
  });
});

describe("routeLegs", () => {
  it("walks, rides each subway line with its stops, then walks to the venue", () => {
    const [line8, line9] = criteriaRoute.summary.lines;
    expect(routeLegs(criteriaRoute)).toEqual([
      { kind: "walk" },
      { kind: "subway", line: line8, stops: 1 },
      { kind: "subway", line: line9, stops: 3 },
      { kind: "walk" },
    ]);
  });

  it("takes bus numbers and stops from the bus ride", () => {
    expect(routeLegs(criteriaRoute.alternatives![1])).toEqual([
      { kind: "walk" },
      { kind: "bus", names: ["30-3", "3412"], stops: 11 },
      { kind: "walk" },
    ]);
  });

  it("falls back to the bus numbers of the bus_board right before the ride", () => {
    const steps = busRoute.steps.map((step) => (step.kind === "bus_ride" ? { ...step, buses: undefined } : step));
    expect(routeLegs({ ...busRoute, steps })).toContainEqual({ kind: "bus", names: ["301", "3412"], stops: 24 });
  });

  it("uses null stops when the ride has no stop count", () => {
    const steps = route.steps.map((step) => (step.kind === "ride" ? { ...step, stopsTotal: undefined } : step));
    expect(routeLegs({ ...route, steps })).toContainEqual({ kind: "subway", line: route.summary.lines[0], stops: null });
  });

  it("merges back-to-back rides on the same line", () => {
    const ride = route.steps.find((step) => step.kind === "ride")!;
    const steps = [ride, { ...ride, id: "x", stopsTotal: 3 }];
    expect(routeLegs({ ...route, steps })).toEqual([{ kind: "subway", line: ride.line, stops: 20 }]);
  });

  it("counts a lone arrive at the end as a walk", () => {
    const ride = route.steps.find((step) => step.kind === "ride")!;
    const arrive = route.steps.find((step) => step.kind === "arrive")!;
    expect(routeLegs({ ...route, steps: [ride, arrive] })).toEqual([
      { kind: "subway", line: ride.line, stops: 17 },
      { kind: "walk" },
    ]);
  });
});

describe("whyThisRoute", () => {
  it("returns null without criteria", () => {
    expect(whyThisRoute(route, 2)).toBeNull();
    expect(whyThisRoute({ ...route, criteria: [] }, 2)).toBeNull();
  });

  it("names the criteria against the other routes", () => {
    expect(whyThisRoute(transferRoute, 2)).toEqual({
      title: "Fastest · Least walking",
      body: "Out of 2 routes, this one is the fastest and the one with the least walking.",
    });
  });

  it("says when it is the only route", () => {
    expect(whyThisRoute(criteriaRoute, 1)).toEqual({ title: "Fastest", body: "This is the only route found." });
  });
});

describe("RouteOverviewPeek", () => {
  it("shows the arrival clock, the trip minutes and Guide me", () => {
    const onGuide = vi.fn();
    render(<RouteOverviewPeek route={route} nowMs={nowMs} onGuide={onGuide} onChangeOrigin={vi.fn()} />);
    expect(screen.getByRole("heading", { name: "Arrive 16:28" })).toBeTruthy();
    expect(screen.getByText("48 min if you leave now")).toBeTruthy();
    expect(screen.queryByRole("list", { name: "Routes" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Guide me" }));
    expect(onGuide).toHaveBeenCalledTimes(1);
  });
});

describe("RouteOverviewBody", () => {
  function renderBody(followed: Route) {
    const onSwitchRoute = vi.fn();
    render(<RouteOverviewBody route={followed} nowMs={nowMs} onSwitchRoute={onSwitchRoute} />);
    return { onSwitchRoute };
  }

  it("explains why this route was picked", () => {
    renderBody(criteriaRoute);
    expect(screen.getByText("Why this route")).toBeTruthy();
    expect(screen.getByText("Out of 3 routes, this one is the fastest.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Guide me" })).toBeNull();
  });

  it("leaves out the why card without criteria", () => {
    renderBody(route);
    expect(screen.queryByText("Why this route")).toBeNull();
  });

  it("labels each route card with its criteria and time range", () => {
    renderBody(criteriaRoute);
    const [current, direct, walk] = rows();
    expect(within(current).getByText("Fastest")).toBeTruthy();
    expect(within(current).getByText(timeRangeLabel(nowMs, 22))).toBeTruthy();
    expect(within(direct).getByText("Fewest transfers")).toBeTruthy();
    expect(within(direct).getByText(timeRangeLabel(nowMs, 31))).toBeTruthy();
    expect(within(walk).getByText("Least walking")).toBeTruthy();
  });

  it("marks the followed route with a primary border", () => {
    renderBody(criteriaRoute);
    expect(rows()[0].getAttribute("aria-current")).toBe("true");
    expect(rows()[0].className).toMatch(/\bborder-primary\b/);
  });

  it("lists the legs in order with stops and decorative separators", () => {
    renderBody(criteriaRoute);
    const [current, direct] = rows();
    expect(within(current).getByText("Line 8")).toBeTruthy();
    expect(within(current).getByText("1 stop")).toBeTruthy();
    expect(within(current).getByText("Line 9")).toBeTruthy();
    expect(within(current).getByText("3 stops")).toBeTruthy();
    expect(within(current).getAllByTestId("leg-walk")).toHaveLength(2);
    for (const node of within(current).getAllByText("›")) expect(node.getAttribute("aria-hidden")).toBe("true");
    expect(within(direct).getByText("3216")).toBeTruthy();
    expect(within(direct).getByText("9 stops")).toBeTruthy();
  });

  it("draws walking legs as a decorative svg and names them for screen readers", () => {
    renderBody(criteriaRoute);
    for (const leg of within(rows()[0]).getAllByTestId("leg-walk")) {
      expect(leg.getAttribute("role")).toBe("img");
      expect(leg.getAttribute("aria-label")).toBe("Walk");
      expect(leg.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
      expect(leg.getAttribute("aria-hidden")).toBeNull();
    }
  });

  it("keeps criterion badges off the verdict colors", () => {
    renderBody(criteriaRoute);
    expect(within(rows()[0]).getByText("Fastest").getAttribute("data-tone")).toBe("brand");
  });

  it("says Direct without transfers and counts them otherwise", () => {
    renderBody(criteriaRoute);
    const [current, direct] = rows();
    expect(within(current).getByText("1 transfer")).toBeTruthy();
    expect(within(current).getByText("560 m walk")).toBeTruthy();
    expect(within(direct).getByText("Direct")).toBeTruthy();
    expect(within(direct).getByText("640 m walk")).toBeTruthy();
  });
});

describe("RouteOverview", () => {
  it("shows the origin name and a Change button that calls onChangeOrigin", () => {
    const { onChangeOrigin } = renderOverview();
    expect(screen.getByText(route.origin.label)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Change" }));
    expect(onChangeOrigin).toHaveBeenCalledTimes(1);
  });

  it("shows the whole origin name without cutting it off", () => {
    renderOverview();
    expect(screen.getByText(route.origin.label).className).not.toMatch(/\btruncate\b/);
  });

  it("describes the Change button with the origin it changes", () => {
    renderOverview();
    const describedBy = screen.getByRole("button", { name: "Change" }).getAttribute("aria-describedby");
    expect(describedBy).toBeTruthy();
    expect(document.getElementById(describedBy!)?.textContent).toContain(route.origin.label);
  });

  it("shows the arrival clock and trip minutes, and Guide me calls onGuide", () => {
    const { onGuide } = renderOverview();
    expect(screen.getByRole("heading", { name: `Arrive ${clockLabel(nowMs + route.summary.totalMinutes * 60_000)}` })).toBeTruthy();
    expect(screen.getByText(`${route.summary.totalMinutes} min if you leave now`)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Guide me" }));
    expect(onGuide).toHaveBeenCalledTimes(1);
  });

  it("shows the followed route first as Current and it cannot be picked", () => {
    renderOverview();
    const [current] = rows();
    expect(within(current).getByText("Current")).toBeTruthy();
    expect(within(current).getByText("Subway")).toBeTruthy();
    expect(within(current).getByText("48 min")).toBeTruthy();
    expect(within(current).getByText("Line 5")).toBeTruthy();
    expect(within(current).queryByRole("button")).toBeNull();
  });

  it("reads the total time on every route card, alternatives included in the button name", () => {
    renderOverview();
    const minutes = `${route.summary.totalMinutes} min`;
    expect(within(rows()[0]).getByText(minutes).getAttribute("aria-hidden")).toBeNull();
    expect(within(rows()[1]).getByRole("button", { name: /70 min/ })).toBeTruthy();
  });

  it("has one pickable row per alternative", () => {
    renderOverview();
    expect(rows()).toHaveLength(1 + route.alternatives!.length);
    expect(within(screen.getByRole("list", { name: "Routes" })).getAllByRole("button")).toHaveLength(
      route.alternatives!.length,
    );
  });

  it("shows mode, time, transfers, walk and bus numbers on the bus alternative", () => {
    renderOverview();
    const busRow = rows()[1];
    expect(within(busRow).getByText("Bus")).toBeTruthy();
    expect(within(busRow).getByText("70 min")).toBeTruthy();
    expect(within(busRow).getByText("Direct")).toBeTruthy();
    expect(within(busRow).getByText("750 m walk")).toBeTruthy();
    expect(within(busRow).getByText("301")).toBeTruthy();
    expect(within(busRow).getByText("3412")).toBeTruthy();
    expect(within(busRow).queryByText("Current")).toBeNull();
  });

  it("shows each bus number once in first-seen order", () => {
    renderOverview();
    const busRow = rows()[1];
    expect(within(busRow).getAllByText("301")).toHaveLength(1);
    const names = within(busRow).getAllByText(/^(301|3412)$/).map((node) => node.textContent);
    expect(names).toEqual(["301", "3412"]);
  });

  it("paints the subway line with its line color", () => {
    renderOverview();
    const line = within(rows()[0]).getByTestId("line-5");
    expect(line.getAttribute("style")).toContain("background-color");
  });

  it("uses the singular for one transfer and labels walk routes", () => {
    const followed: Route = {
      ...route,
      alternatives: [{ ...busRoute, summary: { ...busRoute.summary, transfers: 1 } }, walkRoute],
    };
    renderOverview(followed);
    expect(within(rows()[1]).getByText("1 transfer")).toBeTruthy();
    expect(within(rows()[2]).getByText("Walk")).toBeTruthy();
    expect(within(rows()[2]).getByText("9 min")).toBeTruthy();
    expect(within(rows()[2]).getByText("600 m walk")).toBeTruthy();
  });

  it("calls onSwitchRoute with the alternative index", () => {
    const followed: Route = { ...route, alternatives: [...route.alternatives!, walkRoute] };
    const { onSwitchRoute } = renderOverview(followed);
    fireEvent.click(within(rows()[2]).getByRole("button"));
    expect(onSwitchRoute).toHaveBeenCalledWith(1);
    fireEvent.click(within(rows()[1]).getByRole("button"));
    expect(onSwitchRoute).toHaveBeenLastCalledWith(0);
    expect(onSwitchRoute).toHaveBeenCalledTimes(2);
  });

  it.each([
    ["missing", undefined],
    ["empty", []],
  ])("shows only the Current row when alternatives are %s", (_label, alternatives) => {
    renderOverview({ ...route, alternatives });
    expect(rows()).toHaveLength(1);
    expect(within(rows()[0]).getByText("Current")).toBeTruthy();
    expect(within(screen.getByRole("list", { name: "Routes" })).queryByRole("button")).toBeNull();
  });

  it("names the route provider", () => {
    renderOverview();
    expect(screen.getByText(`via ${route.provider.name}`)).toBeTruthy();
  });
});
