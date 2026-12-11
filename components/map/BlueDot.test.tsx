import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { BlueDot } from "./BlueDot";

afterEach(cleanup);

describe("BlueDot", () => {
  it("hides the heading cone when there is no heading", () => {
    render(<BlueDot headingDeg={null} />);
    expect(screen.queryByTestId("heading-cone")).toBeNull();
  });

  it("rotates the heading cone to the heading", () => {
    render(<BlueDot headingDeg={90} />);
    expect(screen.getByTestId("heading-cone").style.transform).toContain("rotate(90deg)");
  });
});
