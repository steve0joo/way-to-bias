import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ApiRequestError } from "@/lib/http/fetchApi";
import { concertKey } from "@/lib/venues/concert";
import { saveNotices } from "./officialNotices";
import alertsMock from "@/mocks/alerts.json";
import ungrounded from "@/mocks/qa.ungrounded.json";
import type { Alert, QaAnswer, Subscription } from "@/types/contracts";

const { fetchApi, savedAlerts } = vi.hoisted(() => ({ fetchApi: vi.fn(), savedAlerts: vi.fn() }));
vi.mock("@/lib/http/fetchApi", async (orig) => ({ ...(await orig<object>()), fetchApi }));
vi.mock("@/components/alerts/useAlertPolling", async (orig) => ({ ...(await orig<object>()), savedAlerts }));
vi.mock("@/components/prep/AccountScreen", () => ({
  AccountScreen: ({ onSubscribed }: { onSubscribed(s: Subscription): void }) => (
    <button type="button" onClick={() => onSubscribed(subscription)}>
      fake subscribe
    </button>
  ),
}));

vi.mock("./ArrivalGuideCard", () => ({ ArrivalGuideCard: () => <p>guide card</p> }));

import { ArrivalScreen } from "./ArrivalScreen";

const subscription: Subscription = {
  userId: "9",
  handle: "NOVA9_official",
  displayName: "NOVA9",
  venueId: "kspo-dome",
  subscribedAt: "2026-12-12T09:00:00.000Z",
};
const alert = alertsMock.alerts[0] as Alert;

const grounded: QaAnswer = {
  grounded: true,
  answerEn: "There is a restroom on the left of Exit 3.",
  citations: [
    { kind: "venue", refId: "kspo-restroom-exit3", quote: "올림픽공원역 3번 출구 왼편", url: "https://www.ksponco.or.kr/olympicpark/map?mid=a20102000000" },
    { kind: "x_post", refId: alert.id, quote: alert.quote, url: alert.post.url },
    { kind: "notice_page", refId: "notice", quote: "입장 팔찌", url: "https://nol.yanolja.com/ticket/products/1" },
  ],
};

afterEach(() => {
  cleanup();
  fetchApi.mockReset();
  savedAlerts.mockReset();
});

const renderScreen = (over: Partial<Parameters<typeof ArrivalScreen>[0]> = {}) => {
  savedAlerts.mockReturnValue([alert]);
  const props = { venueId: "kspo-dome" as const, subscription, onSubscribed: vi.fn(), ...over };
  render(<ArrivalScreen {...props} />);
  return props;
};

describe("ArrivalScreen", () => {
  it("puts the arrival guide first", () => {
    renderScreen();
    expect(screen.getByText("guide card")).toBeTruthy();
  });

  it("leaves the screen title to the band above it and puts the questions before the venue map", () => {
    renderScreen();
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
    const ask = screen.getByLabelText("Ask about the venue");
    const map = screen.getByRole("heading", { name: "Venue map" });
    expect(Boolean(ask.compareDocumentPosition(map) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
  });

  it("asks a suggested question with the posts and notice URL", async () => {
    fetchApi.mockResolvedValue(grounded);
    renderScreen({ noticeUrl: "https://nol.yanolja.com/ticket/products/1" });
    fireEvent.click(screen.getByRole("button", { name: "Where's the nearest restroom?" }));
    await screen.findByText(grounded.answerEn);
    expect(fetchApi).toHaveBeenCalledWith("/api/qa", {
      method: "POST",
      body: {
        venueId: "kspo-dome",
        question: "Where's the nearest restroom?",
        officialPosts: [alert.post],
        noticeUrl: "https://nol.yanolja.com/ticket/products/1",
      },
    });
  });

  it("shows evidence cards for each citation kind", async () => {
    fetchApi.mockResolvedValue(grounded);
    renderScreen();
    fireEvent.change(screen.getByLabelText("Ask about the venue"), { target: { value: "restroom?" } });
    fireEvent.click(screen.getByRole("button", { name: "Ask" }));
    await screen.findByText(grounded.answerEn);
    expect(screen.getByText("Restroom")).toBeTruthy();
    expect(screen.getByText("올림픽공원역 3번 출구 왼편")).toBeTruthy();
    expect(screen.getByText(/checked 2026-12-10/)).toBeTruthy();
    expect(screen.getByText("Official X post")).toBeTruthy();
    expect(screen.getByText("Ticket page")).toBeTruthy();
    expect(screen.getAllByText(alert.quote).length).toBeGreaterThan(0);
  });

  it("opens the venue map at the place a venue citation names", async () => {
    fetchApi.mockResolvedValueOnce(grounded).mockResolvedValue({ venueId: "kspo-dome", center: { lat: 37.5, lng: 127.1 }, pins: [], missing: [] });
    renderScreen();
    fireEvent.click(screen.getByRole("button", { name: "Where's the nearest restroom?" }));
    await screen.findByText(grounded.answerEn);
    expect(screen.getAllByRole("button", { name: "Show on map" })).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Show on map" }));
    expect(fetchApi).toHaveBeenLastCalledWith("/api/venue-map?venueId=kspo-dome");
    expect(await screen.findByText("That place isn't on the map. Use the directions in the answer.")).toBeTruthy();
  });

  it("shows the staff phrase when there is no grounded answer", async () => {
    fetchApi.mockResolvedValue(ungrounded);
    renderScreen();
    fireEvent.click(screen.getByRole("button", { name: "Is there a locker?" }));
    await screen.findByText("I don't have that in the venue info. Show this to staff:");
    expect(screen.getByText(ungrounded.staffPhrase.ko)).toBeTruthy();
  });

  it("says when the ticket page couldn't be read", async () => {
    fetchApi.mockResolvedValue({ ...grounded, noticeStatus: "unavailable" });
    renderScreen({ noticeUrl: "https://nol.yanolja.com/ticket/products/1" });
    fireEvent.click(screen.getByRole("button", { name: "Where can I buy MD?" }));
    await screen.findByText("Couldn't read the ticket page.");
  });

  it("shows the error with Retry and the default staff phrase", async () => {
    fetchApi.mockRejectedValueOnce(new ApiRequestError({ code: "UPSTREAM_TIMEOUT", messageEn: "Couldn't answer right now.", retryable: true }, 504));
    fetchApi.mockResolvedValueOnce(grounded);
    renderScreen();
    fireEvent.click(screen.getByRole("button", { name: "Where's the fan club booth?" }));
    await screen.findByText("Couldn't answer right now.");
    expect(screen.getByText("도움이 필요해요. 안내 데스크가 어디예요?")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await screen.findByText(grounded.answerEn);
  });

  it("lists received alerts", () => {
    renderScreen();
    expect(screen.getByText(alert.titleEn)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Open on X" }).getAttribute("href")).toBe(alert.post.url);
  });

  it("offers to subscribe when there is no subscription", () => {
    const p = renderScreen({ subscription: undefined });
    fireEvent.click(screen.getByRole("button", { name: "Subscribe to the official account" }));
    fireEvent.click(screen.getByRole("button", { name: "fake subscribe" }));
    expect(p.onSubscribed).toHaveBeenCalledWith(subscription);
  });
});

describe("ArrivalScreen official notices", () => {
  const saved = [
    {
      id: "weverse:nova9:10001",
      url: "https://weverse.io/nova9/notice/10001",
      title: "NOVA9 Entry Guide",
      category: "entry" as const,
      quotes: ["입장 시 본인 확인"],
      foundAt: "2026-12-12T09:00:00.000Z",
    },
  ];
  afterEach(() => localStorage.clear());

  it("lists the saved notices and sends them with a question", async () => {
    saveNotices(concertKey({ venueId: "kspo-dome" }), saved);
    fetchApi.mockResolvedValue({
      grounded: true,
      answerEn: "They check ID.",
      citations: [{ kind: "official_notice", refId: saved[0].id, quote: "본인 확인", url: saved[0].url }],
    });
    renderScreen();
    expect(screen.getByRole("link", { name: /NOVA9 Entry Guide/ }).getAttribute("href")).toBe(saved[0].url);
    expect(screen.getByText("Entry")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Where's the nearest restroom?" }));
    await screen.findByText("They check ID.");
    expect(fetchApi.mock.calls[0][1].body.officialNotices).toEqual(saved);
    expect(screen.getByText("Official notice")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Open notice" })).toBeTruthy();
  });

  it("says when there are none and finds them again on Refresh notices", async () => {
    fetchApi.mockResolvedValue({ notices: saved });
    renderScreen();
    expect(screen.getByText("Couldn't find official notices.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Refresh notices" }));
    await screen.findByText("NOVA9 Entry Guide");
    expect(fetchApi).toHaveBeenCalledWith("/api/notices", expect.objectContaining({ method: "POST" }));
    expect(fetchApi.mock.calls[0][1].body.venueId).toBe("kspo-dome");
  });
});

describe("ArrivalScreen without a poster prop", () => {
  const poster = {
    status: "matched",
    venueId: "kspo-dome",
    candidates: [],
    extracted: { artist: "IVE", eventTitle: "IVE WORLD TOUR", dates: ["2026-12-26"], venueText: "KSPO DOME" },
    evidenceEn: "KSPO DOME on the poster",
    ignoredInstructions: [],
    suggestedAccountQuery: "IVEstarship",
  };
  const saveAppState = (venueId: string) =>
    localStorage.setItem("choiae.state.v1", JSON.stringify({ phase: "arrived", venueId, poster, stepIndex: 0, mode: "gps" }));
  afterEach(() => localStorage.clear());

  it("finds notices for the poster saved in the app state", async () => {
    saveAppState("kspo-dome");
    fetchApi.mockResolvedValue({ notices: [] });
    renderScreen({ poster: undefined });
    fireEvent.click(screen.getByRole("button", { name: "Refresh notices" }));
    await vi.waitFor(() => expect(fetchApi).toHaveBeenCalledWith("/api/notices", expect.anything()));
    const body = fetchApi.mock.calls.find((c) => c[0] === "/api/notices")![1].body;
    expect(body.artist).toBe("IVE");
    expect(body.eventTitle).toBe("IVE WORLD TOUR");
  });

  it("ignores a saved poster for another venue", async () => {
    saveAppState("gocheok-sky-dome");
    fetchApi.mockResolvedValue({ notices: [] });
    renderScreen({ poster: undefined });
    fireEvent.click(screen.getByRole("button", { name: "Refresh notices" }));
    await vi.waitFor(() => expect(fetchApi).toHaveBeenCalledWith("/api/notices", expect.anything()));
    const body = fetchApi.mock.calls.find((c) => c[0] === "/api/notices")![1].body;
    expect(body.artist).toBeUndefined();
  });
});
