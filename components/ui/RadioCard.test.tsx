import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { RadioCard } from "./RadioCard";

const options = [
  { value: "a", label: "A" },
  { value: "b", label: "B" },
];

afterEach(cleanup);

describe("RadioCard state feedback", () => {
  it("animates colors and presses down on each card", () => {
    render(<RadioCard name="s" value="a" options={options} onChange={() => {}} />);
    const label = screen.getByText("A").closest("label");
    const cls = (label?.className ?? "").split(" ");
    expect(cls).toContain("transition");
    expect(cls).toContain("duration-120");
    expect(cls).toContain("active:scale-95");
  });

  it("turns the movement off for reduced motion", () => {
    render(<RadioCard name="s" value="a" options={options} onChange={() => {}} />);
    const cls = (screen.getByText("B").closest("label")?.className ?? "").split(" ");
    expect(cls).toContain("motion-reduce:transition-none");
    expect(cls).toContain("motion-reduce:active:scale-100");
  });
});
