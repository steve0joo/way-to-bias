import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { FollowUp } from "./FollowUp";

afterEach(cleanup);

describe("FollowUp", () => {
  it("offers fixed choices as quick replies grouped under the question", () => {
    const answer = vi.fn();
    render(<FollowUp ask="ticketMethod" answer={answer} />);
    const group = screen.getByRole("group", { name: "What does your ticket order page say: mobile, on-site pickup, or delivery?" });
    expect(within(group).getAllByRole("button").map((b) => b.textContent)).toEqual(["Mobile", "On-site pickup", "Delivered"]);
    expect(group.querySelector("[data-slot=button]")).toBeNull();
    fireEvent.click(within(group).getByRole("button", { name: "Mobile" }));
    expect(answer).toHaveBeenCalledExactlyOnceWith({ ticketMethod: "mobile" }, "Mobile");
  });

  it("shows concert dates in words and answers with the date itself", () => {
    const answer = vi.fn();
    render(<FollowUp ask="visitDate" dates={["2026-11-13", "2026-11-14"]} answer={answer} />);
    const group = screen.getByRole("group", { name: "Which date are you attending?" });
    expect(within(group).getAllByRole("button").map((b) => b.textContent)).toEqual(["Fri, Nov 13", "Sat, Nov 14"]);
    fireEvent.click(within(group).getByRole("button", { name: "Sat, Nov 14" }));
    expect(answer).toHaveBeenCalledExactlyOnceWith({ visitDate: "2026-11-14" }, "2026-11-14");
  });

  it("asks for free text in one row, naming the field without repeating the question on screen", () => {
    const answer = vi.fn();
    render(<FollowUp ask="section" answer={answer} />);
    const field = screen.getByRole("textbox", { name: "Which section is on your ticket?" });
    expect(screen.getByText("Which section is on your ticket?").className).toContain("sr-only");
    const send = screen.getByRole("button", { name: "Continue" });
    expect(send.hasAttribute("disabled")).toBe(true);
    fireEvent.change(field, { target: { value: " A3 " } });
    fireEvent.click(send);
    expect(answer).toHaveBeenCalledExactlyOnceWith({ section: "A3" }, " A3 ");
  });

  it("opens the number keyboard for the standing number and says why a value is refused", () => {
    const answer = vi.fn();
    render(<FollowUp ask="standing_number" answer={answer} />);
    const field = screen.getByRole("textbox", { name: "What's your standing entry number?" });
    expect(field.getAttribute("inputmode")).toBe("numeric");
    fireEvent.change(field, { target: { value: "12a" } });
    expect(screen.getByText("Use numbers only, like 120.")).toBeTruthy();
    expect(field.getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByRole("button", { name: "Continue" }).hasAttribute("disabled")).toBe(true);
    fireEvent.change(field, { target: { value: "120" } });
    expect(screen.queryByText("Use numbers only, like 120.")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(answer).toHaveBeenCalledExactlyOnceWith({ standingNumber: 120 }, "120");
  });
});
