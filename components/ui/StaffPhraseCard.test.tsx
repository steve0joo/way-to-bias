import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { StaffPhraseCard } from "./StaffPhraseCard";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function prefersReducedMotion(reduce: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: reduce, media: query, addEventListener() {}, removeEventListener() {} }));
}

describe("StaffPhraseCard", () => {
  it("shows the phrase as a card with a Full screen rail as its only button", () => {
    render(<StaffPhraseCard ko="3번 출구가 어디예요?" en="Where is exit 3?" />);
    expect(screen.getByText("Show to staff")).toBeTruthy();
    expect(screen.getByText("3번 출구가 어디예요?").closest("button")).toBeNull();
    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(1);
    expect(buttons[0].getAttribute("aria-label")).toBe("Full screen: Where is exit 3?");
    expect(buttons[0].textContent).toBe("Full screen");
    expect(buttons[0].querySelector("svg[aria-hidden]")).toBeTruthy();
    expect(buttons[0].className).toContain("bg-primary");
    expect(buttons[0].className).toContain("text-primary-container");
  });

  it("opens the phrase full screen, moves focus to Close and gives it back to the rail on Escape", () => {
    prefersReducedMotion(true);
    render(<StaffPhraseCard ko="3번 출구가 어디예요?" en="Where is exit 3?" />);
    const rail = screen.getByRole("button", { name: /^Full screen/ });
    fireEvent.click(rail);
    const dialog = screen.getByRole("dialog");
    expect(dialog.textContent).toContain("3번 출구가 어디예요?");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Close" }));
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(rail);
  });

  it("grows the full screen out of the card and shrinks it back before closing when motion is allowed", () => {
    vi.useFakeTimers();
    prefersReducedMotion(false);
    render(<StaffPhraseCard ko="3번 출구가 어디예요?" en="Where is exit 3?" />);
    fireEvent.click(screen.getByRole("button", { name: /^Full screen/ }));
    const dialog = screen.getByRole("dialog");
    expect(dialog.style.transform).toContain("scale(");
    act(() => vi.advanceTimersByTime(50));
    expect(dialog.style.transform).toBe("none");
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.getByRole("dialog").style.transform).toContain("scale(");
    act(() => vi.advanceTimersByTime(150));
    expect(screen.getByRole("dialog")).toBeTruthy();
    act(() => vi.advanceTimersByTime(50));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("opens and closes at once without moving when the fan asks for reduced motion", () => {
    prefersReducedMotion(true);
    render(<StaffPhraseCard ko="3번 출구가 어디예요?" en="Where is exit 3?" />);
    fireEvent.click(screen.getByRole("button", { name: /^Full screen/ }));
    expect(screen.getByRole("dialog").style.transform).toBe("");
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("keeps the Ask staff button form", () => {
    render(<StaffPhraseCard ko="3번 출구가 어디예요?" en="Where is exit 3?" trigger="button" />);
    fireEvent.click(screen.getByRole("button", { name: "Ask staff" }));
    expect(screen.getByRole("dialog")).toBeTruthy();
  });
});
