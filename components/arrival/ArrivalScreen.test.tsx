import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { ArrivalScreen } from "./ArrivalScreen";

afterEach(cleanup);

describe("ArrivalScreen", () => {
  it("tells the fan they have arrived", () => {
    render(<ArrivalScreen venueId="kspo-dome" onSubscribed={vi.fn()} />);
    expect(screen.getByText("You've arrived")).toBeTruthy();
  });
});
