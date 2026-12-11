import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { Route } from "@/types/contracts";
import routeMock from "@/mocks/route.gwanghwamun-kspo.json";
import busRouteMock from "@/mocks/route.bus.json";
import walkRouteMock from "@/mocks/route.walk.json";
import { RouteOverview, arriveAboutLabel } from "./RouteOverview";

const route = routeMock as Route;
const walkRoute = walkRouteMock as Route;
const busRoute = busRouteMock as Route;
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

describe("arriveAboutLabel", () => {
  it("adds the trip minutes to now in Seoul time", () => {
    expect(arriveAboutLabel(Date.UTC(2026, 11, 12, 6, 40), 35)).toBe("Arrive about 16:15 if you leave now");
  });

  it("uses the 24-hour clock across midnight", () => {
    expect(arriveAboutLabel(Date.UTC(2026, 11, 12, 14, 50), 25)).toBe("Arrive about 00:15 if you leave now");
  });

  it("drops the seconds instead of rounding up", () => {
    expect(arriveAboutLabel(Date.UTC(2026, 11, 12, 6, 40, 59), 35)).toBe("Arrive about 16:15 if you leave now");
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

  it("shows the total time and arrival estimate, and Guide me calls onGuide", () => {
    const { onGuide } = renderOverview();
    expect(screen.getByRole("heading", { name: `${route.summary.totalMinutes} min` })).toBeTruthy();
    expect(screen.getByText(arriveAboutLabel(nowMs, route.summary.totalMinutes))).toBeTruthy();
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

  it("reads the total time once: the Current row hides its repeat from screen readers", () => {
    renderOverview();
    const minutes = `${route.summary.totalMinutes} min`;
    expect(within(rows()[0]).getByText(minutes).getAttribute("aria-hidden")).toBe("true");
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
    expect(within(busRow).getByText("0 transfers")).toBeTruthy();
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
