import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Button } from "./Button";

afterEach(cleanup);

describe("Button press feedback", () => {
  it("has a press scale and transition on enabled buttons", () => {
    render(<Button>Go</Button>);
    const cls = screen.getByRole("button").className.split(" ");
    expect(cls).toContain("transition");
    expect(cls).toContain("duration-120");
    expect(cls).toContain("enabled:active:scale-95");
  });

  it("turns the movement off for reduced motion", () => {
    render(<Button>Go</Button>);
    const cls = screen.getByRole("button").className.split(" ");
    expect(cls).toContain("motion-reduce:transition-none");
    expect(cls).toContain("motion-reduce:enabled:active:scale-100");
  });

  it("gives no press effect when disabled", () => {
    render(<Button disabled>Go</Button>);
    const cls = screen.getByRole("button").className.split(" ");
    expect(cls).not.toContain("active:scale-95");
    expect(cls).not.toContain("active:opacity-80");
    expect(cls).toContain("disabled:opacity-40");
  });
});
