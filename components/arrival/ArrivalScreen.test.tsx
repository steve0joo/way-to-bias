import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ApiRequestError } from "@/lib/http/fetchApi";
import { concertKey } from "@/lib/venues/concert";
import { saveNotices } from "./officialNotices";
import alertsMock from "@/mocks/alerts.json";
import ungrounded from "@/mocks/qa.ungrounded.json";
import type { AgentReply, Alert, QaAnswer, Subscription } from "@/types/contracts";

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

const guideState = vi.hoisted(() => ({ status: "done" as "loading" | "asking" | "done" }));
vi.mock("./ArrivalGuideThread", async () => {
  const { useEffect } = await import("react");
  return {
    ArrivalGuideThread: ({ onStatus }: { onStatus?(s: string): void }) => {
      useEffect(() => onStatus?.(guideState.status), [onStatus]);
      return <p>guide card</p>;
    },
  };
});

import { ArrivalScreen } from "./ArrivalScreen";

const subscription: Subscription = {
  userId: "9",
  handle: "NOVA9_official",
  displayName: "NOVA9",
  venueId: "kspo-dome",
  subscribedAt: "2026-12-12T09:00:00.000Z",
};
const alert = alertsMock.alerts[0] as Alert;

const agentReply = (qa: QaAnswer, over: Partial<AgentReply> = {}): AgentReply => ({
  text: qa.answerEn,
  grounded: qa.grounded,
  citations: qa.citations,
  ...(qa.staffPhrase && { staffPhrase: qa.staffPhrase }),
  fan: { seat: "unknown", goodsPreordered: null },
  foundNotices: [],
  toolsUsed: [],
  ...over,
});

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
  guideState.status = "done";
  fetchApi.mockReset();
  savedAlerts.mockReset();
});

const groundedReply = agentReply(grounded);
const ungroundedReply = agentReply(ungrounded);

const askByTyping = (question: string) => {
  fireEvent.change(screen.getByLabelText("Message"), { target: { value: question } });
  fireEvent.click(screen.getByRole("button", { name: "Send" }));
};

const renderScreen = (over: Partial<Parameters<typeof ArrivalScreen>[0]> = {}) => {
  savedAlerts.mockReturnValue([alert]);
  const props = { venueId: "kspo-dome" as const, subscription, onSubscribed: vi.fn(), ...over };
  render(<ArrivalScreen {...props} />);
  return props;
};

describe("ArrivalScreen", () => {
  it("opens the chat by saying the fan has arrived, then the arrival guide", () => {
    renderScreen();
    const chat = screen.getByRole("log", { name: "Arrival chat" });
    expect(chat.textContent).toMatch(/You're at KSPO DOME.*guide card/s);
    expect(screen.getAllByTestId("chat-turn")[0].getAttribute("data-role")).toBe("assistant");
  });

  it("scrolls the messages on their own and keeps the composer outside them", () => {
    renderScreen();
    const viewport = screen.getByRole("region", { name: "Messages" });
    expect(viewport.contains(screen.getByRole("log", { name: "Arrival chat" }))).toBe(true);
    expect(viewport.contains(screen.getByLabelText("Message"))).toBe(false);
    expect(viewport.contains(screen.getByRole("button", { name: "Map" }))).toBe(false);
  });

  it("lines the chat up with the bottom dock at the page margin", () => {
    renderScreen();
    const chat = screen.getByRole("log", { name: "Arrival chat" });
    expect(chat.className.split(" ")).toEqual(expect.arrayContaining(["px-page-margin", "pt-gutter-lg", "pb-gutter-lg", "gap-gutter-md"]));
    const dock = screen.getByLabelText("Message").closest("form")!.parentElement as HTMLElement;
    expect(dock.className.split(" ")).toEqual(expect.arrayContaining(["px-page-margin", "pt-gutter-sm", "pb-gutter-md"]));
    const pills = screen.getByRole("button", { name: "Map" }).parentElement as HTMLElement;
    expect(pills.className).toContain("gap-gutter-sm");
  });

  it("labels Map, Notices and Alerts with an icon beside the word", () => {
    renderScreen();
    for (const name of ["Map", "Notices", "Alerts"]) {
      const button = screen.getByRole("button", { name });
      expect(button.textContent).toBe(name);
      expect(button.querySelector("svg[aria-hidden]")).toBeTruthy();
    }
  });

  it("opens the thread with an Arrived marker above the greeting", () => {
    renderScreen();
    const marker = screen.getByText("Arrived").closest("[data-slot=marker]") as HTMLElement;
    expect(marker.getAttribute("data-variant")).toBe("separator");
    expect(Boolean(marker.compareDocumentPosition(screen.getByText(/You're at KSPO DOME/)) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
  });

  it("tells the fan what they can ask instead of offering question buttons", () => {
    renderScreen();
    const hint = screen.getByText("Anything else? Type your question below. I can help with:").closest("[data-testid=chat-turn]") as HTMLElement;
    expect(hint.getAttribute("data-role")).toBe("assistant");
    for (const topic of ["Ticket pickup", "Restrooms and lockers", "Fan club booth", "MD: where to buy and what's sold"]) {
      expect(hint.textContent).toContain(topic);
    }
    expect(screen.queryByRole("group", { name: "Suggested questions" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Is there a locker?" })).toBeNull();
    expect(screen.getByLabelText("Message").getAttribute("placeholder")).toBe("Ask about the venue…");
  });

  it("holds back the hint while the guide waits for an answer", () => {
    guideState.status = "asking";
    renderScreen();
    expect(screen.queryByText("Anything else? Type your question below. I can help with:")).toBeNull();
    expect(screen.getByLabelText("Message")).toBeTruthy();
  });

  it("keeps the venue map out of the chat until the fan opens it", () => {
    fetchApi.mockReturnValue(new Promise(() => {}));
    renderScreen();
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
    expect(screen.queryByRole("dialog", { name: "Venue map" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Map" }));
    expect(screen.getByRole("dialog", { name: "Venue map" })).toBeTruthy();
  });

  it("asks a suggested question with the posts and notice URL", async () => {
    fetchApi.mockResolvedValue(groundedReply);
    renderScreen({ noticeUrl: "https://nol.yanolja.com/ticket/products/1" });
    askByTyping("Where's the nearest restroom?");
    await screen.findByText(grounded.answerEn);
    expect(fetchApi).toHaveBeenCalledWith("/api/agent", {
      method: "POST",
      body: expect.objectContaining({
        venueId: "kspo-dome",
        phase: "arrived",
        messages: [{ role: "fan", text: "Where's the nearest restroom?" }],
        officialPosts: [alert.post],
        noticeUrl: "https://nol.yanolja.com/ticket/products/1",
      }),
    });
  });

  it("shows evidence cards for each citation kind", async () => {
    fetchApi.mockResolvedValue(groundedReply);
    renderScreen();
    fireEvent.change(screen.getByLabelText("Message"), { target: { value: "restroom?" } });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    await screen.findByText(grounded.answerEn);
    expect(screen.getByText("Restroom")).toBeTruthy();
    expect(screen.getByText("올림픽공원역 3번 출구 왼편")).toBeTruthy();
    expect(screen.getByText(/checked 2026-12-10/)).toBeTruthy();
    expect(screen.getByText("Official X post")).toBeTruthy();
    expect(screen.getByText("Ticket page")).toBeTruthy();
    expect(screen.getAllByText(alert.quote).length).toBeGreaterThan(0);
  });

  it("opens the venue map at the place a venue citation names", async () => {
    fetchApi.mockResolvedValueOnce(groundedReply).mockResolvedValue({ venueId: "kspo-dome", center: { lat: 37.5, lng: 127.1 }, pins: [], missing: [] });
    renderScreen();
    askByTyping("Where's the nearest restroom?");
    await screen.findByText(grounded.answerEn);
    expect(screen.getAllByRole("button", { name: "Show on map" })).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Show on map" }));
    expect(screen.getByRole("dialog", { name: "Venue map" })).toBeTruthy();
    expect(fetchApi).toHaveBeenLastCalledWith("/api/venue-map?venueId=kspo-dome");
    expect(await screen.findByText("That place isn't on the map. Use the directions in the answer.")).toBeTruthy();
  });

  it("shows the staff phrase when there is no grounded answer", async () => {
    fetchApi.mockResolvedValue(ungroundedReply);
    renderScreen();
    askByTyping("Is there a locker?");
    await screen.findByText("I don't have that in the venue info. Show this to staff:");
    expect(screen.getByText(ungrounded.staffPhrase.ko)).toBeTruthy();
  });

  it("says when some sources were unavailable", async () => {
    fetchApi.mockResolvedValue(agentReply(grounded, { status: "unavailable" }));
    renderScreen({ noticeUrl: "https://nol.yanolja.com/ticket/products/1" });
    askByTyping("Where can I buy MD?");
    await screen.findByText("Some sources were unavailable.");
  });

  it("shows the error with Retry and the default staff phrase", async () => {
    fetchApi.mockRejectedValueOnce(new ApiRequestError({ code: "UPSTREAM_TIMEOUT", messageEn: "Couldn't answer right now.", retryable: true }, 504));
    fetchApi.mockResolvedValueOnce(groundedReply);
    renderScreen();
    askByTyping("Where's the fan club booth?");
    await screen.findByText("Couldn't answer right now.");
    expect(screen.getByText("도움이 필요해요. 안내 데스크가 어디예요?")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await screen.findByText(grounded.answerEn);
  });

  it("keeps each question and its answer in the chat thread in order", async () => {
    fetchApi.mockResolvedValueOnce(groundedReply).mockResolvedValueOnce(ungroundedReply);
    renderScreen();
    askByTyping("Where's the nearest restroom?");
    await screen.findByText(grounded.answerEn);
    askByTyping("Is there a locker?");
    await screen.findByText("I don't have that in the venue info. Show this to staff:");
    const bubbles = screen.getAllByTestId("chat-turn").map((el) => el.getAttribute("data-role"));
    expect(bubbles).toEqual(["assistant", "assistant", "user", "assistant", "user", "assistant"]);
    const thread = screen.getByRole("log", { name: "Arrival chat" });
    expect(thread.textContent).toMatch(/Where's the nearest restroom\?.*restroom on the left of Exit 3.*Is there a locker\?.*Show this to staff/s);
  });

  it("puts a typed question in the thread and clears the field", async () => {
    fetchApi.mockResolvedValue(groundedReply);
    renderScreen();
    const field = screen.getByLabelText("Message") as HTMLInputElement;
    fireEvent.change(field, { target: { value: "Where is the toilet?" } });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(field.value).toBe("");
    const thread = screen.getByRole("log", { name: "Arrival chat" });
    expect(thread.textContent).toContain("Where is the toilet?");
    await screen.findByText(grounded.answerEn);
  });

  it("retries in the same turn without repeating the question", async () => {
    fetchApi.mockRejectedValueOnce(new ApiRequestError({ code: "UPSTREAM_TIMEOUT", messageEn: "Couldn't answer right now.", retryable: true }, 504));
    fetchApi.mockResolvedValueOnce(groundedReply);
    renderScreen();
    askByTyping("Where's the fan club booth?");
    await screen.findByText("Couldn't answer right now.");
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await screen.findByText(grounded.answerEn);
    expect(screen.queryByText("Couldn't answer right now.")).toBeNull();
    expect(screen.getAllByTestId("chat-turn").map((el) => el.getAttribute("data-role"))).toEqual(["assistant", "assistant", "user", "assistant"]);
  });

  it("lists received alerts in the Alerts sheet", () => {
    renderScreen();
    fireEvent.click(screen.getByRole("button", { name: "Alerts" }));
    expect(screen.getByRole("dialog", { name: "Alerts" })).toBeTruthy();
    expect(screen.getByText(alert.titleEn)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Open on X" }).getAttribute("href")).toBe(alert.post.url);
  });

  it("offers to subscribe when there is no subscription", () => {
    const p = renderScreen({ subscription: undefined });
    fireEvent.click(screen.getByRole("button", { name: "Alerts" }));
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
    fetchApi.mockResolvedValue(
      agentReply({
        grounded: true,
        answerEn: "They check ID.",
        citations: [{ kind: "official_notice", refId: saved[0].id, quote: "본인 확인", url: saved[0].url }],
      }),
    );
    renderScreen();
    fireEvent.click(screen.getByRole("button", { name: "Notices" }));
    expect(screen.getByRole("link", { name: /NOVA9 Entry Guide/ }).getAttribute("href")).toBe(saved[0].url);
    expect(screen.getByText("Entry")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    askByTyping("Where's the nearest restroom?");
    await screen.findByText("They check ID.");
    expect(fetchApi.mock.calls[0][1].body.officialNotices).toEqual(saved);
    expect(screen.getByText("Official notice")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Open notice" })).toBeTruthy();
  });

  it("says when there are none and finds them again on Refresh notices", async () => {
    fetchApi.mockResolvedValue({ notices: saved });
    renderScreen();
    fireEvent.click(screen.getByRole("button", { name: "Notices" }));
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
    fireEvent.click(screen.getByRole("button", { name: "Notices" }));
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
    fireEvent.click(screen.getByRole("button", { name: "Notices" }));
    fireEvent.click(screen.getByRole("button", { name: "Refresh notices" }));
    await vi.waitFor(() => expect(fetchApi).toHaveBeenCalledWith("/api/notices", expect.anything()));
    const body = fetchApi.mock.calls.find((c) => c[0] === "/api/notices")![1].body;
    expect(body.artist).toBeUndefined();
  });
});
