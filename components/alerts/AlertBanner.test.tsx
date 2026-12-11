import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import type { Subscription } from "@/types/contracts";
import { AlertBanner } from "./AlertBanner";

afterEach(cleanup);

const subscription: Subscription = {
  userId: null,
  handle: "NOVA9_official",
  displayName: "NOVA9 (노바나인)",
  venueId: "kspo-dome",
  subscribedAt: "2026-12-12T09:00:00.000Z",
};

describe("AlertBanner", () => {
  it("shows the watched account when subscribed", () => {
    render(<AlertBanner subscription={subscription} />);
    expect(screen.getByText("Watching @NOVA9_official")).toBeTruthy();
  });

  it("renders nothing without a subscription", () => {
    const { container } = render(<AlertBanner />);
    expect(container.innerHTML).toBe("");
  });
});
