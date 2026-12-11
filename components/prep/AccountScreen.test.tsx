import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { AccountScreen } from "./AccountScreen";

afterEach(cleanup);

describe("AccountScreen", () => {
  it("subscribes to the official account with an ISO timestamp", () => {
    const onSubscribed = vi.fn();
    render(<AccountScreen venueId="kspo-dome" query="NOVA9" onSubscribed={onSubscribed} onSkip={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Subscribe" }));
    expect(onSubscribed).toHaveBeenCalledOnce();
    const sub = onSubscribed.mock.calls[0][0];
    expect(sub).toMatchObject({ handle: "NOVA9_official", venueId: "kspo-dome" });
    expect(new Date(sub.subscribedAt).toISOString()).toBe(sub.subscribedAt);
  });

  it("skips without subscribing", () => {
    const onSubscribed = vi.fn();
    const onSkip = vi.fn();
    render(<AccountScreen venueId="kspo-dome" query={null} onSubscribed={onSubscribed} onSkip={onSkip} />);
    fireEvent.click(screen.getByRole("button", { name: "Skip for now" }));
    expect(onSkip).toHaveBeenCalledExactlyOnceWith();
    expect(onSubscribed).not.toHaveBeenCalled();
  });
});
