import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { LineBullet, lineMark } from "./LineBullet";

afterEach(cleanup);

describe("lineMark", () => {
  it("keeps the number of a numbered line", () => {
    expect(lineMark({ id: "9", name: { ko: "9호선", en: "Line 9" }, color: "#BDB092" })).toBe("9");
  });

  it("uses the first Korean letter of a line without a number", () => {
    expect(lineMark({ id: "신분당선", name: { ko: "신분당선", en: "Shinbundang Line" }, color: "#D4003B" })).toBe("신");
  });
});

describe("LineBullet", () => {
  it("shows 신 in the circle for the Shinbundang Line", () => {
    render(<LineBullet line={{ id: "신분당선", name: { ko: "신분당선", en: "Shinbundang Line" }, color: "#D4003B" }} />);
    expect(screen.getByTestId("line-신분당선").textContent).toBe("신");
  });
});
