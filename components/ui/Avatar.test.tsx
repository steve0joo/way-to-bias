import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Avatar } from "./Avatar";

afterEach(cleanup);

describe("Avatar", () => {
  it("shows the picture without announcing it again", () => {
    const { container } = render(<Avatar src="https://pbs.twimg.com/a.jpg" name="NOVA9" />);
    expect(container.querySelector("img")?.getAttribute("alt")).toBe("");
  });

  it("falls back to the first letter when there is no picture or it fails", () => {
    render(<Avatar src={null} name="nova9 fan updates" />);
    expect(screen.getByText("N")).toBeTruthy();
    cleanup();
    const { container } = render(<Avatar src="https://pbs.twimg.com/gone.jpg" name="TXT" />);
    fireEvent.error(container.querySelector("img")!);
    expect(screen.getByText("T")).toBeTruthy();
    expect(container.querySelector("img")).toBeNull();
  });
});
