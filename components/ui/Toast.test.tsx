import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { Toast } from "./Toast";

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("Toast", () => {
  it("shows its content without taking focus", () => {
    render(
      <Toast label="Signs">
        <p>Leave through Exit 8</p>
      </Toast>,
    );
    const toast = screen.getByText("Leave through Exit 8").closest("li") as HTMLElement;
    expect(toast.contains(document.activeElement)).toBe(false);
  });

  it("slides in from the right and out to the left", () => {
    render(
      <Toast label="Signs">
        <p>Hi</p>
      </Toast>,
    );
    const cls = (screen.getByText("Hi").closest("li") as HTMLElement).className;
    expect(cls).toContain("data-[state=open]:animate-toast-slide-in");
    expect(cls).toContain("data-[state=closed]:animate-toast-slide-out");
  });

  it("goes away on its own after six seconds", () => {
    render(
      <Toast label="Signs">
        <p>Hi</p>
      </Toast>,
    );
    act(() => vi.advanceTimersByTime(5900));
    expect(screen.queryByText("Hi")).not.toBeNull();
    act(() => vi.advanceTimersByTime(200));
    expect(screen.queryByText("Hi")).toBeNull();
  });

  it("announces politely instead of interrupting", () => {
    render(
      <Toast label="Signs">
        <p>Hi</p>
      </Toast>,
    );
    act(() => vi.advanceTimersByTime(50));
    expect(screen.getByRole("status").getAttribute("aria-live")).toBe("polite");
  });

  it("names the region that holds toasts", () => {
    render(
      <Toast label="Signs">
        <p>Hi</p>
      </Toast>,
    );
    expect(screen.getByRole("region", { name: "Signs" })).toBeTruthy();
  });
});
