import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ApiRequestError } from "@/lib/http/fetchApi";
import accounts from "@/mocks/x.accounts.json";

const { fetchApi } = vi.hoisted(() => ({ fetchApi: vi.fn() }));
vi.mock("@/lib/http/fetchApi", async (orig) => ({ ...(await orig<object>()), fetchApi }));

import { AccountScreen } from "./AccountScreen";

afterEach(() => {
  cleanup();
  fetchApi.mockReset();
});

const renderScreen = (over: Partial<Parameters<typeof AccountScreen>[0]> = {}) => {
  const props = { venueId: "kspo-dome" as const, query: "NOVA9", onSubscribed: vi.fn(), onSkip: vi.fn(), ...over };
  render(<AccountScreen {...props} />);
  return props;
};

describe("AccountScreen", () => {
  it("searches with the poster's artist name and lists candidates", async () => {
    fetchApi.mockResolvedValue(accounts);
    renderScreen();
    await screen.findByText("@NOVA9_official");
    expect(fetchApi).toHaveBeenCalledWith("/api/x/accounts?q=NOVA9&venueId=kspo-dome");
    expect(screen.getByText("Listed in this show's venue data")).toBeTruthy();
    expect(screen.getAllByRole("link", { name: "Open on X" })[0].getAttribute("href")).toBe("https://x.com/NOVA9_official");
  });

  it("sends a typed @handle as a handle", async () => {
    fetchApi.mockResolvedValue(accounts);
    renderScreen({ query: null });
    fireEvent.change(screen.getByLabelText("Artist or @handle"), { target: { value: "@NOVA9_official" } });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    await screen.findByText("@NOVA9_official");
    expect(fetchApi).toHaveBeenCalledWith("/api/x/accounts?handle=NOVA9_official&venueId=kspo-dome");
  });

  it("does not search until there is a query", () => {
    renderScreen({ query: null });
    expect(fetchApi).not.toHaveBeenCalled();
  });

  it("titles the list with the search and the picked account with the question", async () => {
    fetchApi.mockResolvedValue(accounts);
    renderScreen();
    expect(screen.getByRole("heading", { level: 1, name: "Find the official account" })).toBeTruthy();
    fireEvent.click(await screen.findByRole("button", { name: /NOVA9 \(노바나인\)/ }));
    expect(screen.getByRole("heading", { level: 1, name: "Is this the official account?" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Find the official account" })).toBeNull();
  });

  it("shows recent posts and subscribes after the fan confirms", async () => {
    fetchApi.mockResolvedValue(accounts);
    const p = renderScreen();
    fireEvent.click(await screen.findByRole("button", { name: /NOVA9 \(노바나인\)/ }));
    expect(screen.getByText("Is this the official account?")).toBeTruthy();
    expect(screen.getByText(accounts.candidates[0].recentPosts[0].text)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Yes, subscribe" }));
    expect(p.onSubscribed).toHaveBeenCalledWith(
      expect.objectContaining({ handle: "NOVA9_official", displayName: "NOVA9 (노바나인)", userId: null, venueId: "kspo-dome" }),
    );
    expect(Number.isNaN(Date.parse(p.onSubscribed.mock.calls[0][0].subscribedAt))).toBe(false);
  });

  it("goes back from a candidate to the list", async () => {
    fetchApi.mockResolvedValue(accounts);
    renderScreen();
    fireEvent.click(await screen.findByRole("button", { name: /NOVA9 \(노바나인\)/ }));
    fireEvent.click(screen.getByRole("button", { name: "Back to results" }));
    expect(screen.getByText("@nova9_fanpage")).toBeTruthy();
  });

  it("explains an empty result", async () => {
    fetchApi.mockResolvedValue({ query: "x", candidates: [] });
    renderScreen();
    await screen.findByText("No accounts found. Type the exact @handle.");
  });

  it("shows the X error with Retry and Skip", async () => {
    fetchApi.mockRejectedValueOnce(new ApiRequestError({ code: "RATE_LIMITED", messageEn: "X search isn't responding right now.", retryable: true }, 429));
    fetchApi.mockResolvedValueOnce(accounts);
    const p = renderScreen();
    await screen.findByText("X search isn't responding right now.");
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await screen.findByText("@NOVA9_official");
    fireEvent.click(screen.getByRole("button", { name: "Skip for now" }));
    expect(p.onSkip).toHaveBeenCalled();
  });
});
