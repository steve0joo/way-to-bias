import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import alertsMock from "@/mocks/alerts.json";
import type { Alert, Subscription } from "@/types/contracts";
import type { AlertPolling } from "./useAlertPolling";

const { useAlertPolling } = vi.hoisted(() => ({ useAlertPolling: vi.fn() }));
vi.mock("./useAlertPolling", async (orig) => ({ ...(await orig<object>()), useAlertPolling }));

import { AlertBanner, AlertDetail, AUTO_DISMISS_MS, EXIT_MS } from "./AlertBanner";

afterEach(() => {
  cleanup();
  useAlertPolling.mockReset();
  vi.useRealTimers();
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

  it("shows a small Alerts on indicator that explains the watched account and last check on tap", () => {
    useAlertPolling.mockReturnValue(polling());
    render(<AlertBanner subscription={subscription} />);
    const indicator = screen.getByRole("button", { name: "Alerts on" });
    expect(indicator.querySelector('[data-slot="status-dot"]')).not.toBeNull();
    expect(screen.queryByRole("tooltip")).toBeNull();
    fireEvent.click(indicator);
    expect(screen.getByRole("tooltip").textContent).toBe("Watching @NOVA9_official for new posts. Last checked 16:02.");
  });

  it("leaves the check time out before the first check", () => {
    useAlertPolling.mockReturnValue(polling({ checkedAt: null }));
    render(<AlertBanner subscription={subscription} />);
    fireEvent.click(screen.getByRole("button", { name: "Alerts on" }));
    expect(screen.getByRole("tooltip").textContent).toBe("Watching @NOVA9_official for new posts.");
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
    vi.useFakeTimers();
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(p.acknowledge).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(EXIT_MS));
    expect(p.acknowledge).toHaveBeenCalledWith(alert.id);
  });

  it("lets the new alert slide out before acknowledging it when closed", () => {
    vi.useFakeTimers();
    const p = polling({ fresh: [alert], alerts: [alert] });
    useAlertPolling.mockReturnValue(p);
    render(<AlertBanner subscription={subscription} />);
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(screen.getByRole("alert").dataset.state).toBe("closed");
    expect(p.acknowledge).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(EXIT_MS));
    expect(p.acknowledge).toHaveBeenCalledWith(alert.id);
  });

  it("closes an MD alert by itself after a while", () => {
    vi.useFakeTimers();
    const p = polling({ fresh: [alert], alerts: [alert] });
    useAlertPolling.mockReturnValue(p);
    render(<AlertBanner subscription={subscription} />);
    act(() => vi.advanceTimersByTime(AUTO_DISMISS_MS - 1));
    expect(p.acknowledge).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    act(() => vi.advanceTimersByTime(EXIT_MS));
    expect(p.acknowledge).toHaveBeenCalledWith(alert.id);
  });

  it("keeps an alert that changes the plan until the fan closes it", () => {
    vi.useFakeTimers();
    const cancelled: Alert = { ...alert, category: "cancellation" };
    const p = polling({ fresh: [cancelled], alerts: [cancelled] });
    useAlertPolling.mockReturnValue(p);
    render(<AlertBanner subscription={subscription} />);
    act(() => vi.advanceTimersByTime(AUTO_DISMISS_MS * 3));
    expect(p.acknowledge).not.toHaveBeenCalled();
  });

  it("does not close itself while the fan is touching or focusing it", () => {
    vi.useFakeTimers();
    const p = polling({ fresh: [alert], alerts: [alert] });
    useAlertPolling.mockReturnValue(p);
    render(<AlertBanner subscription={subscription} />);
    const toast = screen.getByRole("alert");
    fireEvent.pointerEnter(toast);
    act(() => vi.advanceTimersByTime(AUTO_DISMISS_MS * 2));
    expect(p.acknowledge).not.toHaveBeenCalled();
    fireEvent.pointerLeave(toast);
    act(() => vi.advanceTimersByTime(AUTO_DISMISS_MS));
    act(() => vi.advanceTimersByTime(EXIT_MS));
    expect(p.acknowledge).toHaveBeenCalledWith(alert.id);
  });

  it("closes when swiped up", () => {
    vi.useFakeTimers();
    const p = polling({ fresh: [alert], alerts: [alert] });
    useAlertPolling.mockReturnValue(p);
    render(<AlertBanner subscription={subscription} />);
    const toast = screen.getByRole("alert");
    fireEvent.pointerDown(toast, { clientY: 200 });
    fireEvent.pointerMove(toast, { clientY: 120 });
    fireEvent.pointerUp(toast, { clientY: 120 });
    act(() => vi.advanceTimersByTime(EXIT_MS));
    expect(p.acknowledge).toHaveBeenCalledWith(alert.id);
  });

  it("stays when dragged only a little", () => {
    vi.useFakeTimers();
    const cancelled: Alert = { ...alert, category: "cancellation" };
    const p = polling({ fresh: [cancelled], alerts: [cancelled] });
    useAlertPolling.mockReturnValue(p);
    render(<AlertBanner subscription={subscription} />);
    const toast = screen.getByRole("alert");
    fireEvent.pointerDown(toast, { clientY: 200 });
    fireEvent.pointerUp(toast, { clientY: 190 });
    act(() => vi.advanceTimersByTime(EXIT_MS));
    expect(p.acknowledge).not.toHaveBeenCalled();
    expect(toast.dataset.state).toBe("open");
  });

  it("closes the opened alert with Escape and returns focus to the banner", () => {
    useAlertPolling.mockReturnValue(polling({ fresh: [alert], alerts: [alert] }));
    render(<AlertBanner subscription={subscription} />);
    fireEvent.click(screen.getByRole("button", { name: new RegExp(alert.titleEn) }));
    const dialog = screen.getByRole("dialog", { name: alert.titleEn });
    expect(dialog.contains(document.activeElement)).toBe(true);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: new RegExp(alert.titleEn) }));
  });

  it("covers the screen with the opened alert and names the account it came from", () => {
    useAlertPolling.mockReturnValue(polling({ fresh: [alert], alerts: [alert] }));
    render(<AlertBanner subscription={subscription} />);
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: new RegExp(alert.titleEn) }));
    expect(screen.getByRole("dialog", { name: alert.titleEn })).toBeTruthy();
    expect(screen.getByText("@NOVA9_official")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Close alert" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByText(alert.titleEn)).toBeTruthy();
  });

  it("lets the dimmed backdrop run behind the rounded corners instead of a plain strip below the band", () => {
    useAlertPolling.mockReturnValue(polling({ fresh: [alert], alerts: [alert] }));
    render(<AlertBanner subscription={subscription} />);
    fireEvent.click(screen.getByRole("button", { name: new RegExp(alert.titleEn) }));
    const backdrop = screen.getByRole("button", { name: "Close alert" });
    expect(backdrop.className).toContain("absolute");
    expect(backdrop.className).toContain("inset-0");
    expect(screen.getByRole("dialog").className).toContain("relative");
  });

  it("shows Alerts paused with Retry", () => {
    const p = polling({ status: "paused" });
    useAlertPolling.mockReturnValue(p);
    render(<AlertBanner subscription={subscription} />);
    fireEvent.click(screen.getByRole("button", { name: "Alerts paused" }));
    expect(screen.getByRole("tooltip").textContent).toBe("Couldn't check @NOVA9_official. Tap Retry to try again.");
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

  it("shows the original post as a post card with the quoted words marked", () => {
    render(<AlertDetail alert={alert} />);
    expect(screen.getByText("@NOVA9_official")).toBeTruthy();
    expect(screen.getByText("[공지] NOVA9 WORLD TOUR [ORBIT] IN SEOUL", { exact: false })).toBeTruthy();
    const marked = screen.getByText(alert.quote);
    expect(marked.tagName).toBe("MARK");
    expect(marked.closest("[lang=ko]")?.textContent).toBe(alert.post.text);
  });

  it("keeps a long post short until the fan asks for all of it", () => {
    const text = `[공지] 안내드립니다.\n${"현장 판매는 오전 11시부터 시작합니다. ".repeat(12)}${alert.quote}\nhttps://t.co/abcdefghij`;
    render(<AlertDetail alert={{ ...alert, post: { ...alert.post, text } }} />);
    const body = screen.getByText(alert.quote).closest("[lang=ko]") as HTMLElement;
    expect(body.className).toContain("line-clamp-6");
    const more = screen.getByRole("button", { name: "Show full post" });
    expect(more.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(more);
    expect(body.className).not.toContain("line-clamp-6");
    expect(screen.getByRole("button", { name: "Show less" }).getAttribute("aria-expanded")).toBe("true");
  });

  it("has no expand button for a short post", () => {
    render(<AlertDetail alert={alert} />);
    expect(screen.queryByRole("button", { name: "Show full post" })).toBeNull();
  });

  it("sizes the post and stock text for a phone", () => {
    render(
      <AlertDetail
        alert={{ ...alert, stock: [{ item: "Slogan", status: "low", source: "image", quote: "슬로건 소량" }] }}
      />,
    );
    for (const text of ["MD stock", "슬로건 소량", "Read from the post image. Check the post."]) {
      expect(screen.getByText(text).className).toContain("text-body-md");
    }
    expect((screen.getByText(alert.quote).closest("[lang=ko]") as HTMLElement).className).toContain("text-body-md");
    expect(screen.getByRole("link", { name: "Open on X" }).className).toContain("min-h-touch");
  });
});

