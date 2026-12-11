import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import alertsMock from "@/mocks/alerts.json";
import type { Alert, Subscription } from "@/types/contracts";
import type { AlertPolling } from "./useAlertPolling";

const { useAlertPolling } = vi.hoisted(() => ({ useAlertPolling: vi.fn() }));
vi.mock("./useAlertPolling", async (orig) => ({ ...(await orig<object>()), useAlertPolling }));

import { AlertBanner, AlertDetail } from "./AlertBanner";

afterEach(() => {
  cleanup();
  useAlertPolling.mockReset();
});

const subscription: Subscription = {
  userId: null,
  handle: "NOVA9_official",
  displayName: "NOVA9 (노바나인)",
  venueId: "kspo-dome",
  subscribedAt: "2026-12-12T09:00:00.000Z",
};
const alert = alertsMock.alerts[0] as Alert;

const polling = (over: Partial<AlertPolling> = {}): AlertPolling => ({
  status: "watching",
  checkedAt: "2026-12-12T16:02:00+09:00",
  alerts: [],
  fresh: [],
  retry: vi.fn(),
  acknowledge: vi.fn(),
  ...over,
});

describe("AlertBanner", () => {
  it("renders nothing without a subscription", () => {
    useAlertPolling.mockReturnValue(polling({ status: "off" }));
    const { container } = render(<AlertBanner />);
    expect(container.innerHTML).toBe("");
  });

  it("polls at the given interval", () => {
    useAlertPolling.mockReturnValue(polling());
    render(<AlertBanner subscription={subscription} pollSeconds={30} />);
    expect(useAlertPolling).toHaveBeenCalledWith(subscription, { intervalMs: 30_000 });
  });

  it("shows the watched account and the last check time when there is nothing new", () => {
    useAlertPolling.mockReturnValue(polling());
    render(<AlertBanner subscription={subscription} />);
    expect(screen.getByText("Watching @NOVA9_official · checked 16:02")).toBeTruthy();
  });

  it("shows Watching before the first check", () => {
    useAlertPolling.mockReturnValue(polling({ checkedAt: null }));
    render(<AlertBanner subscription={subscription} />);
    expect(screen.getByText("Watching @NOVA9_official")).toBeTruthy();
  });

  it("shows a new alert and opens its quote, summary and link", () => {
    const p = polling({ fresh: [alert], alerts: [alert] });
    useAlertPolling.mockReturnValue(p);
    render(<AlertBanner subscription={subscription} />);
    expect(screen.getByText("MD")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: new RegExp(alert.titleEn) }));
    expect(screen.getByText(alert.quote)).toBeTruthy();
    expect(screen.getByText(alert.summaryEn)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Open on X" }).getAttribute("href")).toBe(alert.post.url);
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(p.acknowledge).toHaveBeenCalledWith(alert.id);
  });

  it("shows Alerts paused with Retry", () => {
    const p = polling({ status: "paused" });
    useAlertPolling.mockReturnValue(p);
    render(<AlertBanner subscription={subscription} />);
    expect(screen.getByText("Alerts paused")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(p.retry).toHaveBeenCalled();
  });

  it("lists MD stock and marks what was read from the post image", () => {
    render(
      <AlertDetail
        alert={{
          ...alert,
          stock: [
            { item: "Light stick", status: "sold_out", source: "text", quote: "응원봉 품절" },
            { item: "Slogan", status: "low", source: "image", quote: "슬로건 소량" },
          ],
        }}
      />,
    );
    expect(screen.getByText("MD stock")).toBeTruthy();
    expect(screen.getByText("Light stick")).toBeTruthy();
    expect(screen.getByText("Sold out")).toBeTruthy();
    expect(screen.getByText("Few left")).toBeTruthy();
    expect(screen.getByText("Read from the post image. Check the post.")).toBeTruthy();
  });
});
