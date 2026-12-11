import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import posterMatched from "@/mocks/poster.matched.json";
import { PosterScreen } from "./PosterScreen";

afterEach(cleanup);

describe("PosterScreen", () => {
  it("confirms the sample poster's venue", () => {
    const onConfirmed = vi.fn();
    render(<PosterScreen onConfirmed={onConfirmed} />);
    fireEvent.click(screen.getByRole("button", { name: "Use sample poster" }));
    expect(onConfirmed).toHaveBeenCalledExactlyOnceWith("kspo-dome", posterMatched);
  });
});
