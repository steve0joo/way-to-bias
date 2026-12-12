import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { Button } from "./Button";
import { DisplayTitle } from "./DisplayTitle";
import { ScreenBand } from "./ScreenBand";
import { StepProgress } from "./StepProgress";

afterEach(cleanup);

describe("DisplayTitle", () => {
  it("renders the screen title as a level-1 heading by default", () => {
    render(<DisplayTitle>Is this your venue?</DisplayTitle>);
    expect(screen.getByRole("heading", { level: 1, name: "Is this your venue?" })).toBeTruthy();
  });
  it("can be a level-2 heading when the screen already has a title", () => {
    render(<DisplayTitle as="h2">Is this the official account?</DisplayTitle>);
    expect(screen.getByRole("heading", { level: 2 })).toBeTruthy();
  });
});

describe("ScreenBand", () => {
  it("wraps its content in a block of the given tone", () => {
    render(<ScreenBand tone="crimson">MD</ScreenBand>);
    expect(screen.getByText("MD").getAttribute("data-tone")).toBe("crimson");
  });
  it("is lime unless told otherwise", () => {
    render(<ScreenBand>Confirm</ScreenBand>);
    expect(screen.getByText("Confirm").getAttribute("data-tone")).toBe("lime");
  });
});

describe("StepProgress", () => {
  it("shows the count and exposes it as a progress bar", () => {
    render(<StepProgress current={6} total={10} />);
    expect(screen.getByText("6 / 10")).toBeTruthy();
    const bar = screen.getByRole("progressbar");
    expect(bar.getAttribute("aria-valuenow")).toBe("6");
    expect(bar.getAttribute("aria-valuemax")).toBe("10");
  });
  it("draws one tick per step and fills the ones already reached", () => {
    render(<StepProgress current={3} total={10} />);
    const ticks = screen.getByRole("progressbar").children;
    expect(ticks).toHaveLength(10);
    expect([...ticks].filter((t) => t.getAttribute("data-on") === "true")).toHaveLength(3);
  });
  it("shows a label next to the count", () => {
    render(<StepProgress current={10} total={10} label="Arrived" />);
    expect(screen.getByText("Arrived")).toBeTruthy();
  });
});

describe("Button on a coloured band", () => {
  it("offers a small size for rows of buttons on a phone", () => {
    render(<Button size="sm">Map</Button>);
    expect(screen.getByRole("button", { name: "Map" }).getAttribute("data-size")).toBe("sm");
  });

  it("offers an inverse variant and a large size", () => {
    render(<Button variant="inverse" size="lg">Confirm</Button>);
    const button = screen.getByRole("button", { name: "Confirm" });
    expect(button.getAttribute("data-variant")).toBe("inverse");
    expect(button.getAttribute("data-size")).toBe("lg");
  });
});
