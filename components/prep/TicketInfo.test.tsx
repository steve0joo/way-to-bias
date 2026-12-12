import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { FanProfile } from "@/types/contracts";
import { TicketInfo } from "./TicketInfo";

afterEach(cleanup);

const empty: FanProfile = { seat: "unknown", goodsPreordered: null };

describe("TicketInfo", () => {
  it("asks two labeled questions, each saying what it is for", () => {
    render(<TicketInfo profile={empty} onChange={vi.fn()} />);
    expect(screen.getByRole("radiogroup", { name: "What kind of ticket do you have?" })).toBeTruthy();
    expect(screen.getByRole("radiogroup", { name: "Did you pre-order MD (merchandise)?" })).toBeTruthy();
    expect(screen.getAllByRole("radio")).toHaveLength(5);
  });

  it("explains each seat option in a line of its own", () => {
    render(<TicketInfo profile={empty} onChange={vi.fn()} />);
    const standing = screen.getByRole("radio", { name: /Standing/ }).closest("label");
    expect(standing?.textContent).toMatch(/no assigned seat/i);
  });

  it("checks the seat that is saved and leaves the MD question unanswered by default", () => {
    render(<TicketInfo profile={{ seat: "standing", goodsPreordered: null }} onChange={vi.fn()} />);
    const checked = (screen.getAllByRole("radio") as HTMLInputElement[]).filter((r) => r.checked);
    expect(checked.map((r) => r.closest("label")?.textContent)).toEqual([expect.stringContaining("Standing")]);
  });

  it("reports seat and MD answers without losing the other answer", () => {
    const onChange = vi.fn();
    render(<TicketInfo profile={{ seat: "standing", goodsPreordered: null }} onChange={onChange} />);
    fireEvent.click(screen.getByRole("radio", { name: /No pre-order/ }));
    expect(onChange).toHaveBeenLastCalledWith({ seat: "standing", goodsPreordered: false });
    fireEvent.click(screen.getByRole("radio", { name: /Reserved seat/ }));
    expect(onChange).toHaveBeenLastCalledWith({ seat: "reserved", goodsPreordered: null });
  });

  it("hides the radio circles and shows the choice as a highlighted card with a check", () => {
    render(<TicketInfo profile={{ ...empty, seat: "standing" }} onChange={vi.fn()} />);
    const radios = screen.getAllByRole("radio");
    radios.forEach((r) => expect(r.className).toContain("sr-only"));
    const standing = screen.getByRole("radio", { name: /Standing/ }).closest("label") as HTMLElement;
    const reserved = screen.getByRole("radio", { name: /Reserved seat/ }).closest("label") as HTMLElement;
    expect(standing.getAttribute("data-slot")).toBe("choice-card");
    expect(standing.getAttribute("data-state")).toBe("checked");
    expect(reserved.getAttribute("data-state")).toBe("unchecked");
    expect(standing.querySelector('[data-slot="choice-check"]')).not.toBeNull();
    expect(reserved.querySelector('[data-slot="choice-check"]')).toBeNull();
    expect(standing.className).toContain("has-focus-visible:outline-2");
  });
});
