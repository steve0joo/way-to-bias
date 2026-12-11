import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import mockRoute from "@/mocks/route.gwanghwamun-kspo.json";
import mockBusRoute from "@/mocks/route.bus.json";
import type { Route } from "@/types/contracts";
import { GuideBanner } from "./GuideBanner";

const route = mockRoute as Route;
const steps = route.steps;
const ARRIVE_INDEX = steps.findIndex((s) => s.kind === "arrive");
const LINE_INDEX = steps.findIndex((s) => s.line !== undefined);
const NO_LINE_INDEX = steps.findIndex((s) => s.line === undefined && s.lookFor.length > 0);
const WALK_INDEX = steps.findIndex((s) => s.line === undefined && s.buses === undefined);
const CHOICE_INDEX = steps.findIndex((s) => s.signCheck !== undefined);
const PLAIN_INDEX = steps.findIndex((s) => s.signCheck === undefined);
const busSteps = (mockBusRoute as Route).steps;
const BUS_INDEX = busSteps.findIndex((s) => s.buses !== undefined && s.buses.length > 0);

function setup(stepIndex: number, distanceLeftM?: number | null, stepList = steps) {
  const onClose = vi.fn();
  const onPickStep = vi.fn();
  render(
    <GuideBanner
      steps={stepList}
      stepIndex={stepIndex}
      distanceLeftM={distanceLeftM}
      onClose={onClose}
      onPickStep={onPickStep}
    />,
  );
  return { onClose, onPickStep };
}

function openList() {
  fireEvent.click(screen.getByRole("button", { name: "All steps" }));
  return screen.getByRole("dialog", { name: "All steps" });
}

describe("GuideBanner", () => {
  afterEach(cleanup);

  it("shows the step title as a heading and the step count inside All steps", () => {
    setup(1);
    expect(screen.getByRole("heading", { name: steps[1].titleEn })).toBeTruthy();
    expect(screen.getByRole("button", { name: "All steps" }).textContent).toContain(`2 / ${steps.length}`);
  });

  it("describes All steps with the current step out of the total", () => {
    setup(1);
    const button = screen.getByRole("button", { name: "All steps" });
    const describedBy = button.getAttribute("aria-describedby");
    expect(describedBy).toBeTruthy();
    expect(document.getElementById(describedBy!)?.textContent).toBe(`Step 2 of ${steps.length}`);
  });

  it("moves focus to the current step when the list opens", () => {
    setup(3);
    openList();
    expect(document.activeElement?.getAttribute("aria-current")).toBe("step");
    expect(document.activeElement?.textContent).toContain(steps[3].titleEn);
  });

  it("returns focus to All steps after closing the sheet", () => {
    setup(3);
    const sheet = openList();
    fireEvent.click(within(sheet).getByRole("button", { name: "Close" }));
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "All steps" }));
  });

  it("returns focus to All steps after picking a step", () => {
    setup(3);
    const sheet = openList();
    fireEvent.click(within(sheet).getByRole("button", { name: new RegExp(steps[6].titleEn) }));
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "All steps" }));
  });

  it("shows only the first lookFor sign as a follow chip", () => {
    setup(0);
    const [first, second] = steps[0].lookFor;
    expect(screen.getByText(first.ko)).toBeTruthy();
    expect(screen.getByText("Follow")).toBeTruthy();
    expect(screen.queryByText(second.ko)).toBeNull();
  });

  it("draws no chip when the step has nothing to look for", () => {
    expect(steps[ARRIVE_INDEX].lookFor).toHaveLength(0);
    setup(ARRIVE_INDEX);
    expect(screen.queryByText("Follow")).toBeNull();
    expect(screen.queryByText("✓")).toBeNull();
  });

  it("colors the bar with the step's line color", () => {
    setup(LINE_INDEX);
    const bar = screen.getByTestId("guide-line-color");
    const probe = document.createElement("span");
    probe.style.backgroundColor = steps[LINE_INDEX].line!.color;
    expect(bar.style.backgroundColor).toBe(probe.style.backgroundColor);
  });

  it("leaves the bar without an inline color when the step has no line", () => {
    setup(NO_LINE_INDEX);
    expect(screen.getByTestId("guide-line-color").style.backgroundColor).toBe("");
  });

  it("calls onClose once from Close guide", () => {
    const { onClose } = setup(1);
    fireEvent.click(screen.getByRole("button", { name: "Close guide" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("opens the All steps sheet with one button per step and marks the current step", () => {
    setup(3);
    expect(screen.queryByRole("dialog", { name: "All steps" })).toBeNull();
    const sheet = openList();
    const items = within(sheet)
      .getAllByRole("button")
      .filter((button) => button.textContent !== "Close");
    expect(items).toHaveLength(steps.length);
    const current = items.filter((button) => button.getAttribute("aria-current") === "step");
    expect(current).toHaveLength(1);
    expect(current[0].textContent).toContain(steps[3].titleEn);
  });

  it("picks another step from the list and closes the sheet", () => {
    const { onPickStep } = setup(3);
    const sheet = openList();
    fireEvent.click(within(sheet).getByRole("button", { name: new RegExp(steps[6].titleEn) }));
    expect(onPickStep).toHaveBeenCalledTimes(1);
    expect(onPickStep).toHaveBeenCalledWith(6);
    expect(screen.queryByRole("dialog", { name: "All steps" })).toBeNull();
  });

  it("closes the sheet without picking when Close is pressed", () => {
    const { onPickStep } = setup(3);
    const sheet = openList();
    fireEvent.click(within(sheet).getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog", { name: "All steps" })).toBeNull();
    expect(onPickStep).not.toHaveBeenCalled();
  });

  it("closes the sheet without picking when the current step is pressed", () => {
    const { onPickStep } = setup(3);
    const sheet = openList();
    fireEvent.click(within(sheet).getByRole("button", { name: new RegExp(steps[3].titleEn) }));
    expect(screen.queryByRole("dialog", { name: "All steps" })).toBeNull();
    expect(onPickStep).not.toHaveBeenCalled();
  });

  it("shows the line number in a hidden vehicle box on the line color", () => {
    setup(LINE_INDEX);
    const box = screen.getByTestId("guide-line-color");
    expect(box.getAttribute("aria-hidden")).toBe("true");
    expect(box.textContent).toBe(steps[LINE_INDEX].line!.id);
  });

  it("shows the first bus number in the vehicle box for a bus step", () => {
    setup(BUS_INDEX, undefined, busSteps);
    expect(screen.getByTestId("guide-line-color").textContent).toBe(busSteps[BUS_INDEX].buses![0].name);
  });

  it("shows a walking icon in the vehicle box for a step without a line or bus", () => {
    setup(WALK_INDEX);
    const box = screen.getByTestId("guide-line-color");
    expect(box.querySelector("svg")).toBeTruthy();
    expect(box.textContent).toBe("");
  });

  it("shows the distance left under the vehicle box", () => {
    setup(LINE_INDEX, 1234);
    expect(screen.getByText("1.2 km")).toBeTruthy();
    expect(screen.getByText("1.2 km").parentElement?.textContent).toBe("1.2 km left");
  });

  it("shows no distance when the distance left is unknown", () => {
    setup(LINE_INDEX, null);
    expect(screen.queryByText(/\d (m|km)$/)).toBeNull();
  });

  it("marks a step with a sign check as a choice point", () => {
    setup(CHOICE_INDEX);
    expect(screen.getByText("Choice point")).toBeTruthy();
  });

  it("does not mark a step without a sign check as a choice point", () => {
    setup(PLAIN_INDEX);
    expect(screen.queryByText("Choice point")).toBeNull();
  });
});
