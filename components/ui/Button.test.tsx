import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Button } from "./Button";

afterEach(cleanup);

describe("Button", () => {
  it("draws a visible edge on every quiet variant", () => {
    for (const variant of ["secondary", "outline"] as const) {
      render(<Button variant={variant}>{variant}</Button>);
      expect(screen.getByRole("button", { name: variant }).className).toMatch(/\bborder\b/);
    }
  });

  it("draws the ghost variant with no fill and no edge until it is touched", () => {
    render(<Button variant="ghost">ghost</Button>);
    const cls = screen.getByRole("button", { name: "ghost" }).className;
    expect(cls).toContain("bg-transparent");
    expect(cls.split(" ")).not.toContain("border");
  });

  it("answers hover, press and keyboard focus on every variant", () => {
    for (const variant of ["primary", "secondary", "outline", "ghost", "inverse"] as const) {
      render(<Button variant={variant}>{variant}</Button>);
      const cls = screen.getByRole("button", { name: variant }).className;
      expect(cls).toContain("hover:");
      expect(cls).toContain("active:scale-98");
      expect(cls).toContain("focus-visible:outline-2");
    }
  });

  it("keeps its label, shows a spinner and blocks clicks while pending", () => {
    const onClick = vi.fn();
    render(<Button pending onClick={onClick}>Search</Button>);
    const button = screen.getByRole("button", { name: /Search/ });
    expect(button.getAttribute("aria-busy")).toBe("true");
    expect((button as HTMLButtonElement).disabled).toBe(true);
    expect(button.getAttribute("data-pending")).toBe("true");
    expect(button.querySelector('[data-slot="spinner"]')).not.toBeNull();
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("can say what it is doing while pending", () => {
    render(<Button pending pendingText="Searching…">Search</Button>);
    expect(screen.getByRole("button").textContent).toBe("Searching…");
  });

  it("has no spinner when idle", () => {
    render(<Button>Search</Button>);
    expect(screen.getByRole("button").querySelector('[data-slot="spinner"]')).toBeNull();
    expect(screen.getByRole("button").getAttribute("aria-busy")).toBeNull();
  });
});
