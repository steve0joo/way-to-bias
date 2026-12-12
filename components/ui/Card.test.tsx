import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "./Card";

afterEach(cleanup);

describe("Card", () => {
  it("keeps the filled look by default so existing screens don't change", () => {
    render(<Card data-testid="card">x</Card>);
    expect(screen.getByTestId("card").className).toContain("bg-surface-low");
  });

  it("draws an outlined card on the page background", () => {
    render(<Card tone="outline" data-testid="card">x</Card>);
    const card = screen.getByTestId("card");
    expect(card.className).toContain("border-outline-variant");
    expect(card.className).not.toContain("bg-surface-low");
  });

  it("names its slots the way shadcn does and titles the card with a heading", () => {
    render(
      <Card>
        <CardHeader>
          <CardTitle>Your ticket</CardTitle>
          <CardDescription>Optional</CardDescription>
        </CardHeader>
        <CardContent>body</CardContent>
        <CardFooter>foot</CardFooter>
      </Card>,
    );
    expect(screen.getByRole("heading", { level: 2, name: "Your ticket" })).toBeTruthy();
    for (const slot of ["card-header", "card-title", "card-description", "card-content", "card-footer"]) {
      expect(document.querySelector(`[data-slot="${slot}"]`)).not.toBeNull();
    }
  });

  it("can title a card with plain text when a heading would come before the page title", () => {
    render(<CardTitle as="p">From your poster</CardTitle>);
    expect(screen.queryByRole("heading")).toBeNull();
    expect(screen.getByText("From your poster").tagName).toBe("P");
  });
});
