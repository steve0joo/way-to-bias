import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ApiRequestError } from "@/lib/http/fetchApi";
import { concertKey } from "@/lib/venues/concert";
import guideMock from "@/mocks/guide.json";
import type { ArrivalGuide } from "@/types/contracts";

const { fetchApi } = vi.hoisted(() => ({ fetchApi: vi.fn() }));
vi.mock("@/lib/http/fetchApi", async (orig) => ({ ...(await orig<object>()), fetchApi }));

import { ArrivalGuideThread } from "./ArrivalGuideThread";
import { savedProfile, saveProfile } from "./fanProfile";

const key = concertKey({ venueId: "kspo-dome" });
const guide = guideMock as ArrivalGuide;
const notices = [
  { id: "weverse:nova9:10001", url: "https://weverse.io/nova9/notice/10001", title: "t", category: "entry" as const, quotes: ["q"], foundAt: "x" },
];

afterEach(() => {
  cleanup();
  fetchApi.mockReset();
  localStorage.clear();
});

describe("ArrivalGuideThread", () => {
  it("plans the way in on its own with the saved profile and notices", async () => {
    saveProfile(concertKey({ venueId: "kspo-dome", noticeUrl: "https://nol.yanolja.com/ticket/products/1" }), { seat: "standing", goodsPreordered: true });
    fetchApi.mockResolvedValue(guide);
    render(<ArrivalGuideThread venueId="kspo-dome" notices={notices} noticeUrl="https://nol.yanolja.com/ticket/products/1" />);
    await screen.findByText("Join the on-site MD line");
    expect(fetchApi).toHaveBeenCalledWith("/api/arrival-guide", {
      method: "POST",
      body: {
        venueId: "kspo-dome",
        profile: { seat: "standing", goodsPreordered: true },
        officialNotices: notices,
        noticeUrl: "https://nol.yanolja.com/ticket/products/1",
      },
    });
    expect(screen.getByText("1")).toBeTruthy();
    expect(screen.getByText("Go to the standing entry line")).toBeTruthy();
    expect(screen.getAllByText("Official notice")).toHaveLength(2);
  });

  it("sends the official X posts it was given", async () => {
    saveProfile(key, { seat: "standing", goodsPreordered: true });
    fetchApi.mockResolvedValue(guide);
    const post = { id: "1", handle: "xxrw6t", text: "스탠딩 17시", createdAt: "c", url: "https://x.com/xxrw6t/status/1", hasMedia: null };
    render(<ArrivalGuideThread venueId="kspo-dome" notices={[]} posts={[post]} />);
    await screen.findByText("Join the on-site MD line");
    expect(fetchApi.mock.calls[0][1].body.officialPosts).toEqual([post]);
  });

  it("asks whether the fan wants MD and plans again with the answer", async () => {
    saveProfile(key, { seat: "standing", goodsPreordered: false });
    fetchApi.mockResolvedValueOnce({ followUp: "wants_goods", steps: [], lineFound: true }).mockResolvedValueOnce(guide);
    render(<ArrivalGuideThread venueId="kspo-dome" notices={[]} />);
    await screen.findByText("You didn't pre-order MD. Do you want to buy some on site?");
    fireEvent.click(screen.getByRole("button", { name: "Yes" }));
    await screen.findByText("Join the on-site MD line");
    expect(fetchApi.mock.calls[1][1].body.profile).toEqual({ seat: "standing", goodsPreordered: false, wantsGoods: true });
    expect(savedProfile(key).wantsGoods).toBe(true);
  });

  it("asks the seat type when it is unknown", async () => {
    fetchApi.mockResolvedValueOnce({ followUp: "seat", steps: [], lineFound: true }).mockResolvedValueOnce(guide);
    render(<ArrivalGuideThread venueId="kspo-dome" notices={[]} />);
    await screen.findByText("Is your ticket standing or a reserved seat?");
    fireEvent.click(screen.getByRole("button", { name: "Reserved seat" }));
    await screen.findByText("Join the on-site MD line");
    expect(fetchApi.mock.calls[1][1].body.profile.seat).toBe("reserved");
  });

  it("lines the quick replies up with the start of the chat bubbles, not the avatar", async () => {
    fetchApi.mockResolvedValueOnce({ followUp: "seat", steps: [], lineFound: true });
    render(<ArrivalGuideThread venueId="kspo-dome" notices={[]} />);
    const replies = await screen.findByRole("group", { name: "Quick replies" });
    expect(replies.closest("[data-slot=chat-bubble-aside]")).toBeTruthy();
  });

  it("keeps the question and the fan's answer as chat bubbles and drops the quick replies", async () => {
    fetchApi.mockResolvedValueOnce({ followUp: "seat", steps: [], lineFound: true }).mockResolvedValueOnce(guide);
    render(<ArrivalGuideThread venueId="kspo-dome" notices={[]} />);
    expect(await screen.findByRole("group", { name: "Quick replies" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Reserved seat" }));
    await screen.findByText("Join the on-site MD line");
    expect(screen.getByText("Is your ticket standing or a reserved seat?")).toBeTruthy();
    expect(screen.queryByRole("group", { name: "Quick replies" })).toBeNull();
    const turns = screen.getAllByTestId("chat-turn");
    expect(turns.map((el) => el.getAttribute("data-role"))).toEqual(["assistant", "user", "assistant"]);
    expect(turns[1].textContent).toBe("Reserved seat");
  });

  it("asks one question at a time until the way in is ready", async () => {
    fetchApi
      .mockResolvedValueOnce({ followUp: "seat", steps: [], lineFound: true })
      .mockResolvedValueOnce({ followUp: "wants_goods", steps: [], lineFound: true })
      .mockResolvedValueOnce(guide);
    render(<ArrivalGuideThread venueId="kspo-dome" notices={[]} />);
    fireEvent.click(await screen.findByRole("button", { name: "Standing" }));
    fireEvent.click(await screen.findByRole("button", { name: "No" }));
    await screen.findByText("Join the on-site MD line");
    const turns = screen.getAllByTestId("chat-turn");
    expect(turns.map((el) => el.getAttribute("data-role"))).toEqual(["assistant", "user", "assistant", "user", "assistant"]);
    expect(turns[3].textContent).toBe("No");
    expect(fetchApi.mock.calls[2][1].body.profile).toEqual({ seat: "standing", goodsPreordered: null, wantsGoods: false });
  });

  it("tells the screen while it waits for the fan's answer", async () => {
    const onStatus = vi.fn();
    fetchApi.mockResolvedValueOnce({ followUp: "seat", steps: [], lineFound: true }).mockResolvedValueOnce(guide);
    render(<ArrivalGuideThread venueId="kspo-dome" notices={[]} onStatus={onStatus} />);
    await screen.findByRole("button", { name: "Standing" });
    expect(onStatus).toHaveBeenLastCalledWith("asking");
    fireEvent.click(screen.getByRole("button", { name: "Standing" }));
    await screen.findByText("Join the on-site MD line");
    expect(onStatus).toHaveBeenLastCalledWith("done");
  });

  it("shows the typing dots while it plans", () => {
    fetchApi.mockReturnValue(new Promise(() => undefined));
    render(<ArrivalGuideThread venueId="kspo-dome" notices={[]} />);
    expect(screen.getByRole("status", { name: "Typing" })).toBeTruthy();
  });

  it("shows the staff phrase when it can't find the fan's line", async () => {
    saveProfile(key, { seat: "standing", goodsPreordered: true });
    fetchApi.mockResolvedValue({ followUp: null, steps: [], lineFound: false, staffPhrase: { ko: "스탠딩 대기줄은 어디예요?", en: "Where is the standing line?" } });
    render(<ArrivalGuideThread venueId="kspo-dome" notices={[]} />);
    await screen.findByText("I couldn't find where your line is. Show this to staff:");
    expect(screen.getByText("스탠딩 대기줄은 어디예요?")).toBeTruthy();
  });

  it("shows an error with retry", async () => {
    saveProfile(key, { seat: "standing", goodsPreordered: true });
    fetchApi
      .mockRejectedValueOnce(new ApiRequestError({ code: "UPSTREAM_TIMEOUT", messageEn: "Couldn't plan your way in right now.", retryable: true }, 504))
      .mockResolvedValueOnce(guide);
    render(<ArrivalGuideThread venueId="kspo-dome" notices={[]} />);
    await screen.findByText("Couldn't plan your way in right now.");
    fireEvent.click(screen.getByRole("button", { name: /retry/i }));
    await screen.findByText("Join the on-site MD line");
  });
});
