import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import routeJson from "@/mocks/route.gwanghwamun-kspo.json";
import type { Route } from "@/types/contracts";
import { NavigateScreen } from "./NavigateScreen";

afterEach(cleanup);

const route = routeJson as Route;

function renderAt(stepIndex: number) {
  const onStep = vi.fn();
  const onArrived = vi.fn();
  render(
    <NavigateScreen
      route={route}
      stepIndex={stepIndex}
      mode="sim"
      simSegmentSec={6}
      onStep={onStep}
      onMode={vi.fn()}
      onArrived={onArrived}
      onChangeOrigin={vi.fn()}
    />,
  );
  return { onStep, onArrived };
}

describe("NavigateScreen", () => {
  it("shows the current step out of the total", () => {
    renderAt(0);
    expect(screen.getByText("Step 1 of 10")).toBeTruthy();
  });

  it("moves to the next step", () => {
    const { onStep, onArrived } = renderAt(0);
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(onStep).toHaveBeenCalledExactlyOnceWith(1);
    expect(onArrived).not.toHaveBeenCalled();
  });

  it("arrives from the last step", () => {
    const { onStep, onArrived } = renderAt(route.steps.length - 1);
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(onArrived).toHaveBeenCalledExactlyOnceWith();
    expect(onStep).not.toHaveBeenCalled();
  });
});
