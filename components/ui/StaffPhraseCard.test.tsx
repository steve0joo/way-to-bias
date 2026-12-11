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

  it("keeps the card when trigger is card", () => {
    render(<StaffPhraseCard ko="3번 출구가 어디예요?" en="Where is exit 3?" trigger="card" />);
    expect(screen.queryByRole("button", { name: "Ask someone" })).toBeNull();
    expect(screen.getByRole("button", { name: /3번 출구가 어디예요\?/ })).toBeTruthy();
  });
});
