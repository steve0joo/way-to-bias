import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { ApiRequestError } from "@/lib/http/fetchApi";
import accounts from "@/mocks/x.accounts.json";

const { fetchApi } = vi.hoisted(() => ({ fetchApi: vi.fn() }));
vi.mock("@/lib/http/fetchApi", async (orig) => ({ ...(await orig<object>()), fetchApi }));

import { AccountScreen } from "./AccountScreen";

afterEach(() => {
  cleanup();
  fetchApi.mockReset();
});

function isBefore(a: HTMLElement, b: HTMLElement) {
  return Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
}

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

  it("says it is searching X and holds the place of the list while it waits", () => {
    fetchApi.mockReturnValue(new Promise(() => {}));
    renderScreen();
    expect(screen.getByRole("status").textContent).toContain("Searching X for “NOVA9”");
    const placeholder = screen.getByTestId("account-skeleton");
    expect(placeholder.getAttribute("aria-hidden")).toBe("true");
    expect(placeholder.querySelectorAll('[data-slot="skeleton-row"]')).toHaveLength(3);
  });

  it("lists the accounts as rows of one list and says how many were found", async () => {
    fetchApi.mockResolvedValue(accounts);
    renderScreen();
    const list = await screen.findByRole("list", { name: "Accounts on X" });
    expect(list.querySelectorAll(":scope > li")).toHaveLength(accounts.candidates.length);
    expect(screen.getByText("2 accounts found for “NOVA9”")).toBeTruthy();
    expect(screen.getAllByText("N").length).toBeGreaterThan(0);
  });

  it("opens an account from anywhere on its row and keeps Open on X as its own link", async () => {
    fetchApi.mockResolvedValue(accounts);
    renderScreen();
    const list = await screen.findByRole("list", { name: "Accounts on X" });
    const row = list.querySelector(":scope > li") as HTMLElement;
    expect(row.getAttribute("data-interactive")).toBe("true");
    const open = screen.getByRole("button", { name: /NOVA9 \(노바나인\)/ });
    expect(row.contains(open)).toBe(true);
    expect(open.className).toContain("after:absolute");
    const x = screen.getAllByRole("link", { name: "Open on X" })[0];
    expect(row.contains(x)).toBe(true);
    expect(x.className).toContain("z-10");
  });

  it("shows each account like an X profile row: why it may be official as one quiet line, not badges", async () => {
    fetchApi.mockResolvedValue(accounts);
    renderScreen();
    const signals = (await screen.findAllByRole("list", { name: "Why it may be official" }))[0];
    expect(signals.className).toContain("text-label-eyebrow");
    expect(signals.className).toContain("text-on-surface-variant");
    expect(signals.querySelector('[data-slot="badge"], .rounded-sm')).toBeNull();
    expect(signals.textContent).toBe("Handle appears on the poster·Listed in this show's venue data·Recent posts found by X search");
  });

  it("keeps the account row text small but readable", async () => {
    fetchApi.mockResolvedValue(accounts);
    renderScreen();
    const open = await screen.findByRole("button", { name: /NOVA9 \(노바나인\)/ });
    expect(within(open).getByText("NOVA9 (노바나인)").className).toContain("text-body-sm");
    expect(within(open).getByText("@NOVA9_official").className).toContain("text-label-md");
    expect(screen.getByText(accounts.candidates[0].bio as string).className).toContain("text-label-md");
    expect(screen.getAllByRole("link", { name: "Open on X" })[0].className).toContain("text-label-md");
  });

  it("opens a post from anywhere on its row", async () => {
    fetchApi.mockResolvedValue(accounts);
    renderScreen();
    fireEvent.click(await screen.findByRole("button", { name: /NOVA9 \(노바나인\)/ }));
    const posts = screen.getByRole("list", { name: "Recent posts" });
    const row = posts.querySelector(":scope > li") as HTMLElement;
    expect(row.getAttribute("data-interactive")).toBe("true");
    const link = screen.getByRole("link", { name: "Open post on X, Dec 9, 18:00 KST" });
    expect(link.getAttribute("href")).toBe(accounts.candidates[0].recentPosts[0].url);
    expect(link.className).toContain("after:absolute");
  });

  it("lays out each recent post like an X post: avatar, then name, @handle and time on one line above the text", async () => {
    fetchApi.mockResolvedValue(accounts);
    renderScreen();
    fireEvent.click(await screen.findByRole("button", { name: /NOVA9 \(노바나인\)/ }));
    const row = screen.getByRole("list", { name: "Recent posts" }).querySelector(":scope > li") as HTMLElement;
    expect(row.querySelector('[data-slot="item-media"]')).not.toBeNull();
    const header = row.querySelector('[data-slot="post-header"]') as HTMLElement;
    expect(header.textContent).toBe("NOVA9 (노바나인)@NOVA9_official·Dec 9, 18:00 KST");
    const text = within(row).getByText(accounts.candidates[0].recentPosts[0].text);
    expect(text.className).toContain("text-body-sm");
    expect(isBefore(header, text)).toBe(true);
    expect(row.querySelector('[data-slot="item-actions"]')).toBeNull();
  });

  it("leaves room between the official-account question and its buttons", async () => {
    fetchApi.mockResolvedValue(accounts);
    renderScreen();
    fireEvent.click(await screen.findByRole("button", { name: /NOVA9 \(노바나인\)/ }));
    const question = screen.getByText("Is this the official account?");
    expect(question.parentElement?.className).toContain("gap-gutter-lg");
  });

  it("makes Open on X on the account page a full-size target", async () => {
    fetchApi.mockResolvedValue(accounts);
    renderScreen();
    fireEvent.click(await screen.findByRole("button", { name: /NOVA9 \(노바나인\)/ }));
    expect(screen.getByRole("link", { name: "Open on X" }).className).toContain("min-h-touch");
  });

  it("shows when each recent post was written in Seoul time", async () => {
    fetchApi.mockResolvedValue(accounts);
    renderScreen();
    fireEvent.click(await screen.findByRole("button", { name: /NOVA9 \(노바나인\)/ }));
    const posts = screen.getByRole("list", { name: "Recent posts" });
    expect(posts.textContent).toContain("Dec 9, 18:00 KST");
    expect(posts.textContent).not.toContain("2026-12-09T18:00");
  });

  it("keeps the Search button busy until X answers", () => {
    fetchApi.mockReturnValue(new Promise(() => {}));
    renderScreen();
    const button = screen.getByRole("button", { name: /Searching/ });
    expect(button.getAttribute("aria-busy")).toBe("true");
    expect((button as HTMLButtonElement).disabled).toBe(true);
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

  it("puts the three answers on an account in one group led by a highlighted Yes", async () => {
    fetchApi.mockResolvedValue(accounts);
    renderScreen();
    fireEvent.click(await screen.findByRole("button", { name: /NOVA9 \(노바나인\)/ }));
    const group = screen.getByRole("group", { name: "Is this the official account?" });
    const buttons = within(group).getAllByRole("button");
    expect(buttons.map((b) => b.textContent)).toEqual(["Yes, subscribe", "Back to results", "Skip for now"]);
    expect(buttons.map((b) => b.getAttribute("data-variant"))).toEqual(["primary", "outline", "outline"]);
    expect(buttons[0].getAttribute("data-size")).toBe("lg");
    expect(screen.getAllByRole("button", { name: "Skip for now" })).toHaveLength(1);
  });
});
