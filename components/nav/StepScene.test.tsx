import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import routeJson from "@/mocks/route.gwanghwamun-kspo.json";
import transferJson from "@/mocks/route.transfer.json";
import busJson from "@/mocks/route.bus.json";
import type { Route, RouteStep } from "@/types/contracts";
import { StepScene, sceneKindOf, sceneSigns } from "./StepScene";

const steps = (routeJson as Route).steps;
const transferSteps = (transferJson as Route).steps;
const busSteps = (busJson as Route).steps;
const of = (list: RouteStep[], kind: RouteStep["kind"]) => list.find((step) => step.kind === kind)!;

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function renderScene(step: RouteStep, view: "map" | "scene" = "scene") {
  const onView = vi.fn();
  render(<StepScene step={step} view={view} onView={onView} map={<div data-testid="map" />} />);
  return onView;
}

describe("sceneKindOf", () => {
  it("picks one drawing per step kind and none for walking and arriving", () => {
    expect(steps.map(sceneKindOf)).toEqual([null, "entrance", "machine", "gate", "platform", "board", "ride", "exit", null, null]);
    expect(sceneKindOf(of(transferSteps, "transfer"))).toBe("transfer");
    expect(busSteps.map(sceneKindOf)).toEqual([null, "busStop", "machine", "busBoard", "busRide", null, null]);
  });
});

describe("sceneSigns", () => {
  it("draws the station sign once with the exit number in its own box", () => {
    expect(sceneSigns(steps[0])).toEqual([
      { en: "Gwanghwamun Station", ko: "광화문역", size: "lg", tone: "ink", exitNo: "2" },
    ]);
  });
  it("puts the line number on the gate sign instead of repeating the line name", () => {
    const [sign, ...rest] = sceneSigns(of(steps, "fare_gate"));
    expect(sign).toMatchObject({ en: "Platforms", ko: "타는 곳", line: { id: "5" } });
    expect(rest).toEqual([]);
  });
  it("marks the signs to follow and the one to avoid at a choice point", () => {
    const signs = sceneSigns(of(steps, "platform_direction"));
    expect(signs.map((sign) => [sign.en, sign.mark, sign.tone, sign.size])).toEqual([
      ["Toward Macheon", "yes", "ink", "lg"],
      ["Toward Jongno 3-ga", "yes", "ink", "sm"],
      ["Toward Banghwa", "no", "avoid", "sm"],
    ]);
  });
  it("uses the yellow way-out plate on an exit step", () => {
    expect(sceneSigns(of(steps, "exit"))[0]).toMatchObject({ en: "Way out", tone: "exit", exitNo: "3" });
  });
  it("leaves the exit number out when the route does not know it", () => {
    const step: RouteStep = { ...of(steps, "exit"), exitNo: undefined, dataGaps: ["exitNo"] };
    expect(sceneSigns(step)[0].exitNo).toBeUndefined();
  });
  it("lists every bus that works as its own sign", () => {
    expect(sceneSigns(of(busSteps, "bus_board")).map((sign) => [sign.en, sign.mark])).toEqual([
      ["301", "yes"],
      ["3412", "yes"],
    ]);
  });
  it("shows a name once when the Korean and English are the same", () => {
    const signs = sceneSigns(steps[8]);
    expect(signs.find((sign) => sign.en === "KSPO DOME")?.ko).toBeUndefined();
  });
});

describe("StepScene", () => {
  it("shows the drawing for the step with English above Korean on the sign", () => {
    renderScene(of(steps, "fare_gate"));
    expect(screen.getByTestId("scene-art").getAttribute("data-scene")).toBe("gate");
    const sign = within(screen.getByRole("list", { name: "Signs to look for" })).getByRole("listitem");
    expect(sign.textContent).toBe("5Platforms타는 곳");
  });
  it("paints the drawing with the line colour from the route", () => {
    renderScene(of(steps, "board"));
    expect(screen.getByTestId("scene-art").style.getPropertyValue("--line")).toBe("#996CAC");
  });
  it("writes the exit number, the stop count and the bus numbers into the drawing", () => {
    renderScene(of(steps, "exit"));
    expect(screen.getByTestId("scene-art").textContent).toContain("3");
    cleanup();
    renderScene(of(steps, "ride"));
    expect(screen.getByTestId("scene-art").textContent).toContain("17 stops");
    expect(screen.getByTestId("scene-art").textContent).toContain("Olympic Park");
    cleanup();
    renderScene(of(busSteps, "bus_board"));
    expect(screen.getByTestId("scene-art").textContent).toContain("301");
    cleanup();
    renderScene(of(busSteps, "bus_stop"));
    expect(screen.getByTestId("scene-art").textContent).not.toMatch(/\d/);
  });
  it("shows both line numbers on the transfer drawing", () => {
    renderScene(of(transferSteps, "transfer"));
    const art = screen.getByTestId("scene-art");
    expect(art.textContent).toBe("65");
    expect(art.style.getPropertyValue("--line-from")).toBe("#CD7C2F");
  });
  it("shows the map instead of the drawing in map view and still shows the signs", () => {
    renderScene(of(steps, "fare_gate"), "map");
    expect(screen.queryByTestId("scene-art")).toBeNull();
    expect(screen.getByTestId("map")).toBeTruthy();
    expect(screen.getByText("Platforms")).toBeTruthy();
  });
  it("switches between Map and You'll see", () => {
    const onView = renderScene(of(steps, "fare_gate"));
    expect(screen.getByRole("button", { name: "You'll see" }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Map" }));
    expect(onView).toHaveBeenCalledExactlyOnceWith("map");
  });
  it("has no view switch on a walking step, which only has the map", () => {
    renderScene(steps[0], "scene");
    expect(screen.queryByRole("button", { name: "You'll see" })).toBeNull();
    expect(screen.queryByTestId("scene-art")).toBeNull();
  });
});

describe("StepScene sign toast", () => {
  const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

  it("says what to do at the exit and writes the exit as a labelled plate", () => {
    renderScene(of(steps, "exit"));
    expect(screen.getByText("Leave through Exit 3")).toBeTruthy();
    const plate = screen.getByTestId("exit-plate");
    expect(plate.textContent).toBe("Exit3");
    expect(screen.getByText("3번 출구")).toBeTruthy();
  });

  it("says to enter at the exit while walking to the station", () => {
    renderScene(steps[0], "map");
    expect(screen.getByText("Enter at Exit 2")).toBeTruthy();
  });

  it("slides the signs away after a while and keeps a chip to bring them back", () => {
    renderScene(of(steps, "exit"));
    wait(7000);
    expect(screen.queryByText("Leave through Exit 3")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Show signs again" }));
    expect(screen.getByText("Leave through Exit 3")).toBeTruthy();
  });

  it("shows the new step's signs when the step changes", () => {
    const { rerender } = render(<StepScene step={of(steps, "exit")} view="map" onView={vi.fn()} map={<div />} />);
    wait(7000);
    rerender(<StepScene step={steps[0]} view="map" onView={vi.fn()} map={<div />} />);
    expect(screen.getByText("Enter at Exit 2")).toBeTruthy();
  });

  it("has neither toast nor chip when a step has no sign to look for", () => {
    renderScene({ ...steps[0], lookFor: [], avoid: [], exitNo: undefined }, "map");
    expect(screen.queryByRole("list", { name: "Signs to look for" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Show signs again" })).toBeNull();
  });
});
