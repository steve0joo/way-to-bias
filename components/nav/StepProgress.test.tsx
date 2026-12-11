import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import routeJson from "@/mocks/route.gwanghwamun-kspo.json";
import busRouteJson from "@/mocks/route.bus.json";
import type { Route } from "@/types/contracts";
import { StepProgress } from "./StepProgress";

const route = routeJson as Route;
const busRoute = busRouteJson as Route;

function cssColor(value: string): string {
  const probe = document.createElement("span");
  probe.style.backgroundColor = value;
  return probe.style.backgroundColor;
}

function cells(): HTMLElement[] {
  return Array.from(screen.getByRole("progressbar", { name: "Step progress" }).querySelectorAll<HTMLElement>("[data-state]"));
}

afterEach(cleanup);

describe("StepProgress", () => {
  it("marks steps before the current one done, the current one current, and the rest todo", () => {
    render(<StepProgress steps={route.steps} stepIndex={3} />);
    const bar = screen.getByRole("progressbar", { name: "Step progress" });
    expect(bar.getAttribute("aria-valuemin")).toBe("1");
    expect(bar.getAttribute("aria-valuemax")).toBe("10");
    expect(bar.getAttribute("aria-valuenow")).toBe("4");
    expect(bar.getAttribute("aria-valuetext")).toBe("Step 4 of 10");
    const states = cells().map((cell) => cell.dataset.state);
    expect(states).toHaveLength(10);
    expect(states.filter((s) => s === "done")).toHaveLength(3);
    expect(states.filter((s) => s === "current")).toHaveLength(1);
    expect(states.filter((s) => s === "todo")).toHaveLength(6);
    expect(states[3]).toBe("current");
    expect(states.slice(0, 3)).toEqual(["done", "done", "done"]);
  });

  it("paints a step with a line in the line color and leaves other steps without an inline color", () => {
    render(<StepProgress steps={route.steps} stepIndex={3} />);
    cells().forEach((cell, i) => {
      const color = route.steps[i].line?.color;
      expect(cell.style.backgroundColor).toBe(color ? cssColor(color) : "");
    });
    expect(route.steps.some((s) => s.line)).toBe(true);
    expect(route.steps.some((s) => !s.line)).toBe(true);
  });

  it("follows the step count of a new route when rerendered", () => {
    const { rerender } = render(<StepProgress steps={route.steps} stepIndex={3} />);
    expect(cells()).toHaveLength(10);
    rerender(<StepProgress steps={busRoute.steps} stepIndex={0} />);
    expect(cells()).toHaveLength(busRoute.steps.length);
    const bar = screen.getByRole("progressbar", { name: "Step progress" });
    expect(bar.getAttribute("aria-valuemax")).toBe(String(busRoute.steps.length));
    expect(bar.getAttribute("aria-valuenow")).toBe("1");
    expect(bar.getAttribute("aria-valuetext")).toBe(`Step 1 of ${busRoute.steps.length}`);
  });
});
