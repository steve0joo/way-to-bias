import { describe, expect, it, vi, afterEach } from "vitest";
import { cleanup, fireEvent, render, screen, waitForElementToBeRemoved } from "@testing-library/react";
import { Button } from "./Button";
import { KoSignChip } from "./KoSignChip";
import { StaffPhraseCard } from "./StaffPhraseCard";
import { ErrorState } from "./ErrorState";
import { VerdictBanner } from "./VerdictBanner";

afterEach(cleanup);

describe("Button", () => {
  it("calls onClick and renders its label", () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Next</Button>);
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe("KoSignChip", () => {
  it("shows ✓ for a sign to follow, with Korean and English", () => {
    render(<KoSignChip kind="follow" ko="마천행" en="Macheon" />);
    expect(screen.getByText("✓")).toBeTruthy();
    expect(screen.getByText("마천행")).toBeTruthy();
    expect(screen.getByText("Macheon")).toBeTruthy();
  });
  it("shows ✕ for a sign to avoid", () => {
    render(<KoSignChip kind="avoid" ko="하남검단산행" en="Hanam Geomdansan" />);
    expect(screen.getByText("✕")).toBeTruthy();
  });
  it("announces the mark as text, since aria-label on a span is not read reliably", () => {
    render(<KoSignChip kind="follow" ko="마천행" en="Macheon" />);
    expect(screen.getByText("Follow")).toBeTruthy();
    expect(screen.getByText("✓").getAttribute("aria-hidden")).toBe("true");
  });
  it("shows Korean alone when the sign text has no English gloss", () => {
    render(<KoSignChip kind="avoid" ko="방화 방면" />);
    expect(screen.getByText("Avoid")).toBeTruthy();
    expect(screen.getByText("방화 방면").nextElementSibling).toBeNull();
  });
});

describe("StaffPhraseCard", () => {
  it("opens a full-screen dialog with Korean and English, then closes", async () => {
    render(<StaffPhraseCard ko="3번 출구가 어디예요?" en="Where is exit 3?" />);
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Full screen: Where is exit 3?" }));
    const dialog = screen.getByRole("dialog");
    expect(dialog.textContent).toContain("3번 출구가 어디예요?");
    expect(dialog.textContent).toContain("Where is exit 3?");
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    await waitForElementToBeRemoved(() => screen.queryByRole("dialog"));
  });
});

describe("ErrorState", () => {
  it("shows message, Retry, and optional staff phrase", () => {
    const onRetry = vi.fn();
    render(
      <ErrorState
        message="X search isn't responding right now."
        onRetry={onRetry}
        staffPhrase={{ ko: "도움이 필요해요.", en: "I need help." }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(onRetry).toHaveBeenCalledOnce();
    expect(screen.getByText("X search isn't responding right now.")).toBeTruthy();
    expect(screen.getByText("도움이 필요해요.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Full screen: I need help." })).toBeTruthy();
  });
  it("omits Retry when no handler is given", () => {
    render(<ErrorState message="Oops" />);
    expect(screen.queryByRole("button", { name: "Retry" })).toBeNull();
  });
});

describe("VerdictBanner", () => {
  it.each([
    ["FOLLOW", "Follow this sign", "follow"],
    ["NOT_THIS_WAY", "Not this way", "not-this-way"],
    ["BOTH_LISTED", "This sign shows both ways", "both"],
    ["NO_TARGET", "No sign for your direction here", "neutral"],
    ["UNREADABLE", "Can't read this sign", "neutral"],
  ] as const)("%s renders %s with %s tone", (verdict, text, tone) => {
    render(<VerdictBanner verdict={verdict} />);
    const el = screen.getByRole("status");
    expect(el.textContent).toContain(text);
    expect(el.getAttribute("data-tone")).toBe(tone);
  });
});
