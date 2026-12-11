import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { StaffPhraseCard } from "./StaffPhraseCard";

afterEach(cleanup);

describe("StaffPhraseCard trigger", () => {
  it("draws a single Ask someone button instead of the card", () => {
    render(<StaffPhraseCard ko="3번 출구가 어디예요?" en="Where is exit 3?" trigger="button" />);
    expect(screen.getByRole("button", { name: "Ask someone" })).toBeTruthy();
    expect(screen.queryByText("3번 출구가 어디예요?")).toBeNull();
  });

  it("opens the same full-screen view with the Korean phrase", () => {
    render(<StaffPhraseCard ko="3번 출구가 어디예요?" en="Where is exit 3?" trigger="button" />);
    fireEvent.click(screen.getByRole("button", { name: "Ask someone" }));
    const dialog = screen.getByRole("dialog");
    expect(dialog.textContent).toContain("3번 출구가 어디예요?");
    expect(dialog.textContent).toContain("Where is exit 3?");
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("names the dialog by the English sentence and moves focus to Close", () => {
    render(<StaffPhraseCard ko="3번 출구가 어디예요?" en="Where is exit 3?" trigger="button" />);
    fireEvent.click(screen.getByRole("button", { name: "Ask someone" }));
    expect(screen.getByRole("dialog", { name: "Where is exit 3?" })).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Close" }));
  });

  it("closes on Escape and returns focus to the trigger", () => {
    render(<StaffPhraseCard ko="3번 출구가 어디예요?" en="Where is exit 3?" trigger="button" />);
    const trigger = screen.getByRole("button", { name: "Ask someone" });
    fireEvent.click(trigger);
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("returns focus to the card trigger after Close", () => {
    render(<StaffPhraseCard ko="3번 출구가 어디예요?" en="Where is exit 3?" />);
    const trigger = screen.getByRole("button", { name: /3번 출구가 어디예요\?/ });
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(document.activeElement).toBe(trigger);
  });

  it("keeps Tab on Close while the dialog is open", () => {
    render(<StaffPhraseCard ko="3번 출구가 어디예요?" en="Where is exit 3?" trigger="button" />);
    fireEvent.click(screen.getByRole("button", { name: "Ask someone" }));
    const close = screen.getByRole("button", { name: "Close" });
    const event = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
    close.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });

  it("keeps the card when trigger is card", () => {
    render(<StaffPhraseCard ko="3번 출구가 어디예요?" en="Where is exit 3?" trigger="card" />);
    expect(screen.queryByRole("button", { name: "Ask someone" })).toBeNull();
    expect(screen.getByRole("button", { name: /3번 출구가 어디예요\?/ })).toBeTruthy();
  });
});
