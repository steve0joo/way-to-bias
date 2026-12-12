import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { Button } from "./Button";
import { ButtonGroup } from "./ButtonGroup";

afterEach(cleanup);

describe("ButtonGroup", () => {
  it("is a named group that stacks its buttons vertically by default", () => {
    render(
      <ButtonGroup aria-label="Answer">
        <Button>Yes</Button>
        <Button variant="outline">No</Button>
      </ButtonGroup>,
    );
    const group = screen.getByRole("group", { name: "Answer" });
    expect(group.getAttribute("data-slot")).toBe("button-group");
    expect(group.getAttribute("data-orientation")).toBe("vertical");
    expect(group.className).toContain("flex-col");
    expect(screen.getAllByRole("button").map((b) => b.parentElement)).toEqual([group, group]);
  });

  it("joins the buttons by rounding only the outer corners and sharing the borders between them", () => {
    render(<ButtonGroup aria-label="Answer" />);
    const cls = screen.getByRole("group").className;
    expect(cls).toContain("*:rounded-none");
    expect(cls).toContain("*:first:rounded-t-lg");
    expect(cls).toContain("*:last:rounded-b-lg");
    expect(cls).toContain("*:not-first:border-t-0");
  });

  it("joins side by side when horizontal", () => {
    render(<ButtonGroup aria-label="Answer" orientation="horizontal" />);
    const group = screen.getByRole("group");
    expect(group.getAttribute("data-orientation")).toBe("horizontal");
    expect(group.className).toContain("*:first:rounded-s-lg");
    expect(group.className).toContain("*:not-first:border-s-0");
  });
});
