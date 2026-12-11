import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { Route } from "@/types/contracts";
import routeMock from "@/mocks/route.gwanghwamun-kspo.json";
import busRouteMock from "@/mocks/route.bus.json";
import walkRouteMock from "@/mocks/route.walk.json";
import { OtherRoutesSheet } from "./OtherRoutesSheet";

const route = routeMock as Route;
const walkRoute = walkRouteMock as Route;
const busRoute = busRouteMock as Route;

function renderSheet(followed: Route = route, open = true) {
  const onPick = vi.fn();
  const onClose = vi.fn();
  render(<OtherRoutesSheet route={followed} open={open} onClose={onClose} onPick={onPick} />);
  return { onPick, onClose };
}

function rows() {
  return within(screen.getByRole("list", { name: "Routes" })).getAllByRole("listitem");
}

afterEach(cleanup);

describe("OtherRoutesSheet", () => {
  it("renders nothing when closed", () => {
    renderSheet(route, false);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("opens a sheet titled Other routes", () => {
    renderSheet();
    expect(screen.getByRole("dialog", { name: "Other routes" })).toBeTruthy();
  });

  it("shows the followed route first as Current and it cannot be picked", () => {
    renderSheet();
    const [current] = rows();
    expect(within(current).getByText("Current")).toBeTruthy();
    expect(within(current).getByText("Subway")).toBeTruthy();
    expect(within(current).getByText("48 min")).toBeTruthy();
    expect(within(current).getByText("Line 5")).toBeTruthy();
    expect(within(current).queryByRole("button")).toBeNull();
  });

  it("has one pickable row per alternative", () => {
    renderSheet();
    expect(rows()).toHaveLength(1 + route.alternatives!.length);
    expect(within(screen.getByRole("list", { name: "Routes" })).getAllByRole("button")).toHaveLength(
      route.alternatives!.length,
    );
  });

  it("shows mode, time, transfers, walk and bus numbers on the bus alternative", () => {
    renderSheet();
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
    renderSheet();
    const busRow = rows()[1];
    expect(within(busRow).getAllByText("301")).toHaveLength(1);
    const names = within(busRow).getAllByText(/^(301|3412)$/).map((node) => node.textContent);
    expect(names).toEqual(["301", "3412"]);
  });

  it("paints the subway line with its line color", () => {
    renderSheet();
    const line = within(rows()[0]).getByTestId("line-5");
    expect(line.getAttribute("style")).toContain("background-color");
  });

  it("uses the singular for one transfer and labels walk routes", () => {
    const followed: Route = {
      ...route,
      alternatives: [{ ...busRoute, summary: { ...busRoute.summary, transfers: 1 } }, walkRoute],
    };
    renderSheet(followed);
    expect(within(rows()[1]).getByText("1 transfer")).toBeTruthy();
    expect(within(rows()[2]).getByText("Walk")).toBeTruthy();
    expect(within(rows()[2]).getByText("9 min")).toBeTruthy();
    expect(within(rows()[2]).getByText("600 m walk")).toBeTruthy();
  });

  it("calls onPick with the alternative index and does not close by itself", () => {
    const followed: Route = { ...route, alternatives: [...route.alternatives!, walkRoute] };
    const { onPick, onClose } = renderSheet(followed);
    fireEvent.click(within(rows()[2]).getByRole("button"));
    expect(onPick).toHaveBeenCalledWith(1);
    fireEvent.click(within(rows()[1]).getByRole("button"));
    expect(onPick).toHaveBeenLastCalledWith(0);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("calls onClose from the sheet Close button", () => {
    const { onClose } = renderSheet();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
