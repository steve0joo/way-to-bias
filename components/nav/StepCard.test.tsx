import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import routeJson from "@/mocks/route.gwanghwamun-kspo.json";
import transferJson from "@/mocks/route.transfer.json";
import busJson from "@/mocks/route.bus.json";
import type { Route, RouteStep } from "@/types/contracts";
import { StepBand, StepFoot, StepNav, stepFact } from "./StepCard";

const steps = (routeJson as Route).steps;
const transferSteps = (transferJson as Route).steps;
const busSteps = (busJson as Route).steps;
const of = (list: RouteStep[], kind: RouteStep["kind"]) => list.find((step) => step.kind === kind)!;

afterEach(cleanup);

function renderFoot(step: RouteStep, extra: Partial<Parameters<typeof StepFoot>[0]> = {}) {
  const handlers = { onHowToPay: vi.fn() };
  render(<StepFoot step={step} {...handlers} {...extra} />);
  return handlers;
}

describe("stepFact", () => {
  it("gives the walking time and distance on a walk", () => {
    expect(stepFact(steps[0])).toBe("About 3 min, 200 m");
  });
  it("gives the first stop when boarding", () => {
    expect(stepFact(of(steps, "board"))).toBe("First stop: Jongno 3-ga");
  });
  it("gives the transfer walk", () => {
    expect(stepFact(of(transferSteps, "transfer"))).toBe("About 2 min, 80 m");
  });
  it("says either bus works when more than one bus goes there", () => {
    expect(stepFact(of(busSteps, "bus_board"))).toBe("Either bus works.");
  });
  it("is null when the step has nothing to add", () => {
    expect(stepFact(of(steps, "fare_gate"))).toBeNull();
    expect(stepFact({ ...steps[0], walkMeters: undefined, walkMinutes: undefined })).toBeNull();
  });
  it("leaves out a first stop the route does not know", () => {
    expect(stepFact({ ...of(steps, "board"), dataGaps: ["firstStop"] })).toBeNull();
  });
});

describe("StepBand", () => {
  it("shows the step count, Walk and the title on a lime band for a walking step", () => {
    render(<StepBand step={steps[0]} total={10} />);
    expect(screen.getByText("1 / 10")).toBeTruthy();
    expect(screen.getByText("Walk")).toBeTruthy();
    const title = screen.getByRole("heading", { level: 1, name: steps[0].titleEn });
    expect(title.closest("[data-tone]")?.getAttribute("data-tone")).toBe("lime");
  });
  it("shows the line number and name on an aubergine band for a subway step", () => {
    const step = of(steps, "board");
    render(<StepBand step={step} total={10} />);
    expect(screen.getByText("Line 5")).toBeTruthy();
    expect(screen.getByTestId("line-5").style.backgroundColor).toBeTruthy();
    expect(screen.getByRole("heading").closest("[data-tone]")?.getAttribute("data-tone")).toBe("aubergine");
  });
  it("keeps the band short so the drawing and step actions fit under it", () => {
    render(<StepBand step={of(steps, "board")} total={10} />);
    const band = screen.getByRole("heading").closest("[data-tone]") as HTMLElement;
    expect(band.classList).toContain("py-gutter-lg");
    expect(band.classList).toContain("gap-gutter-sm");
  });
  it("says Bus on a bus step", () => {
    render(<StepBand step={of(busSteps, "bus_board")} total={7} />);
    expect(screen.getByText("Bus")).toBeTruthy();
  });
});

describe("StepFoot", () => {
  it("shows the one-line fact and Ask staff", () => {
    renderFoot(steps[0]);
    expect(screen.getByText("About 3 min, 200 m")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Ask staff" })).toBeTruthy();
  });
  it("opens the staff phrase full screen from Ask staff", () => {
    renderFoot(steps[0]);
    fireEvent.click(screen.getByRole("button", { name: "Ask staff" }));
    expect(within(screen.getByRole("dialog")).getByText(steps[0].staffPhrase.ko)).toBeTruthy();
  });
  it("leaves Check a sign out of the step actions", () => {
    renderFoot(of(steps, "board"));
    expect(screen.queryByRole("button", { name: "Check a sign" })).toBeNull();
  });
  it("offers How to pay on the transit card step and the bus boarding step only", () => {
    const handlers = renderFoot(of(steps, "transit_card"));
    fireEvent.click(screen.getByRole("button", { name: "How to pay" }));
    expect(handlers.onHowToPay).toHaveBeenCalledOnce();
    cleanup();
    renderFoot(of(busSteps, "bus_board"));
    expect(screen.getByRole("button", { name: "How to pay" })).toBeTruthy();
    cleanup();
    renderFoot(of(steps, "fare_gate"));
    expect(screen.queryByRole("button", { name: "How to pay" })).toBeNull();
  });
  it("puts the staff phrase first when the route is missing a value", () => {
    const step: RouteStep = { ...of(steps, "exit"), exitNo: undefined, dataGaps: ["exitNo"] };
    renderFoot(step);
    expect(screen.getByText("Exit number not available. Ask staff:")).toBeTruthy();
    expect(screen.getByText(step.staffPhrase.ko)).toBeTruthy();
  });
  it("names an unknown missing field as Some details and joins several", () => {
    renderFoot({ ...steps[0], dataGaps: ["exitNo", "somethingNew"] });
    expect(screen.getByText("Exit number, Some details not available. Ask staff:")).toBeTruthy();
  });
});

describe("StepNav", () => {
  it("calls back for Back and Next", () => {
    const handlers = { onBack: vi.fn(), onNext: vi.fn() };
    render(<StepNav nextDisabled={false} {...handlers} />);
    const nav = within(screen.getByRole("navigation", { name: "Steps" }));
    fireEvent.click(nav.getByRole("button", { name: "Back" }));
    fireEvent.click(nav.getByRole("button", { name: "Next" }));
    expect(handlers.onBack).toHaveBeenCalledOnce();
    expect(handlers.onNext).toHaveBeenCalledOnce();
  });
  it("disables Next when told to", () => {
    render(<StepNav nextDisabled onBack={() => {}} onNext={() => {}} />);
    expect((screen.getByRole("button", { name: "Next" }) as HTMLButtonElement).disabled).toBe(true);
  });
});
