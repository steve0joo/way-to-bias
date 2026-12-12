import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { Skeleton, SkeletonShape } from "./Skeleton";

afterEach(cleanup);

describe("Skeleton", () => {
  it("draws its bars in a color that shows on the white page", () => {
    const { container } = render(<Skeleton lines={2} />);
    const bars = container.querySelectorAll('[data-slot="skeleton"]');
    expect(bars).toHaveLength(2);
    for (const bar of bars) expect(bar.className).toContain("bg-surface-low");
  });

  it("draws a free shape that screen readers skip", () => {
    const { container } = render(<SkeletonShape className="size-10 rounded-full" />);
    const shape = container.firstChild as HTMLElement;
    expect(shape.getAttribute("aria-hidden")).toBe("true");
    expect(shape.className).toContain("size-10");
    expect(shape.className).toContain("bg-surface-low");
  });
});
