import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { Separator } from "./Separator";

afterEach(cleanup);

describe("Separator", () => {
  it("is decorative by default", () => {
    const { container } = render(<Separator />);
    expect((container.firstChild as HTMLElement).getAttribute("aria-hidden")).toBe("true");
    expect(screen.queryByRole("separator")).toBeNull();
  });

  it("exposes a separator when it splits content", () => {
    render(<Separator decorative={false} />);
    expect(screen.getByRole("separator")).toBeTruthy();
  });

  it("puts a short word between two lines", () => {
    render(<Separator label="or" />);
    expect(screen.getByText("or")).toBeTruthy();
  });
});
