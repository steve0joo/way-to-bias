import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { FieldDescription, FieldError, FieldLegend, FieldSet } from "./Field";

afterEach(cleanup);

describe("Field", () => {
  it("names a radio group by its legend", () => {
    render(
      <FieldSet role="radiogroup">
        <FieldLegend>What kind of ticket do you have?</FieldLegend>
        <input type="radio" aria-label="Standing" />
      </FieldSet>,
    );
    expect(screen.getByRole("radiogroup", { name: "What kind of ticket do you have?" })).toBeTruthy();
  });

  it("shows helper text quietly and errors in the error color", () => {
    render(
      <>
        <FieldDescription>Works with NOL</FieldDescription>
        <FieldError>Not a ticket page</FieldError>
      </>,
    );
    expect(screen.getByText("Works with NOL").className).toContain("text-on-surface-variant");
    expect(screen.getByText("Not a ticket page").className).toContain("text-error");
  });

  it("draws nothing for an empty error", () => {
    const { container } = render(<FieldError>{null}</FieldError>);
    expect(container.innerHTML).toBe("");
  });
});
