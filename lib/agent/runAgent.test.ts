import { describe, expect, it, vi } from "vitest";
import { getVenue } from "@/lib/venues";
import type { AgentRequest, OfficialNotice } from "@/types/contracts";
import { ASK_SEAT_EN, ASK_STANDING_EN, runAgent, type AgentDeps, type AgentDraft } from "./runAgent";

const venue = getVenue("kspo-dome")!;
const facility = venue.facilities[0];
const notice: OfficialNotice = { id: "n1", title: "DAY6 공지", url: "https://weverse.io/day6/notice/1", category: "ticket", quotes: ["티켓은 모바일로만 수령합니다"], foundAt: "2026-12-12T05:00:00Z" };
const mobileOnlyQuote = "본 공연은 모바일티켓 서비스로만 이용 가능하며, 실물티켓이 제공되지 않으므로 배송 및 현장 수령은 진행하지 않습니다.";
const mobileOnlyTicketNotice: OfficialNotice = {
  id: "nol:26007138", title: "BOYNEXTDOOR ticket information", url: "https://nol.yanolja.com/ticket/products/26007138",
  category: "ticket", quotes: [mobileOnlyQuote], foundAt: "2026-12-12T05:00:00Z",
};

const base: AgentRequest = { venueId: "kspo-dome", artist: "DAY6", dates: ["2026-12-20"], messages: [{ role: "fan", text: "Where is the restroom?" }], fan: { seat: "reserved", goodsPreordered: null } };

function deps(draft: Partial<AgentDraft>, onTools?: (tools: { name: string; run: (i: unknown) => Promise<string> }[]) => Promise<void>): AgentDeps {
  return {
    now: "2026-12-12T05:00:00Z",
    agent: vi.fn(async (args) => {
      await onTools?.(args.tools);
      return { value: { grounded: false, answerEn: "", citations: [], staffPhrase: { ko: "", en: "" }, fanUpdate: { seat: "none", standingNumber: null }, ...draft } as never, calls: [] };
    }),
    findNotices: vi.fn(async () => [notice]),
    readBodies: vi.fn(async () => ({})),
    readPage: vi.fn(async (url: string) => ({ url, text: "입장은 오후 5시부터" })),
  };
}

describe("runAgent", () => {
  const merch: OfficialNotice = { ...notice, id: "merch", category: "md", title: "Official Merch Pickup Guide", quotes: ["Merch pickup booth at Gate 2."] };
  const album: OfficialNotice = { ...merch, id: "album", title: "Official Album Pickup Guide", quotes: ["Album pickup booth at Gate 9."] };
  it("uses a merch body without a booth or a second search", async () => {
    const d = deps({});
    d.readBodies = vi.fn(async () => ({ merch: "Light Stick 45,000 KRW. T-shirt 30,000 KRW." }));
    const reply = await runAgent({ ...base, venue, officialNotices: [album, { ...merch, quotes: ["Official Merch"] }],
      messages: [{ role: "fan", text: "MD 가격 얼마야?" }] }, d);
    expect(d.findNotices).not.toHaveBeenCalled();
    expect(reply.text).toContain("Light Stick 45,000 KRW");
    expect(reply.text).toContain("T-shirt 30,000 KRW");
    expect(reply.citations[0]).toMatchObject({ refId: merch.id, url: merch.url });
  });

  it("adds missing products from a new excerpt of the same notice", async () => {
    const d = deps({ action: "nearby", query: "goods_booth" });
    d.findNotices = vi.fn(async () => [{ ...merch, quotes: ["Products: Light Stick and Hoodie."] }]);
    const reply = await runAgent({ ...base, venue, officialNotices: [album, merch],
      messages: [{ role: "fan", text: "Where can I buy MD and what is sold?" }] }, d);
    expect(reply.text).toContain("Light Stick and Hoodie");
    expect(reply.text).toContain("Merch pickup booth at Gate 2");
    expect(reply.text).not.toContain("Gate 9");
    expect(reply.action).toBeUndefined();
  });

  it("does not claim a pickup location confirms on-site sales", async () => {
    const d = deps({});
    d.findNotices = vi.fn(async () => []);
    const reply = await runAgent({ ...base, venue, officialNotices: [merch],
      messages: [{ role: "fan", text: "Where can I buy merch?" }] }, d);
    expect(d.findNotices).toHaveBeenCalledOnce();
    expect(reply.text).toContain("only verify part");
    expect(reply.text).toContain("pickup booth at Gate 2");
    expect(reply.citations[0].url).toBe(merch.url);
  });

  it("searches past album-only results and keeps merch pickup separate from tickets", async () => {
    const d = deps({});
    d.findNotices = vi.fn(async () => [merch]);
    const reply = await runAgent({ ...base, venue, officialNotices: [album],
      messages: [{ role: "fan", text: "굿즈 현장 수령 어디서 해?" }] }, d);
    expect(d.findNotices).toHaveBeenCalledOnce();
    expect(reply.grounded).toBe(true);
    expect(reply.text).toContain("Gate 2");
    expect(reply.text).not.toContain("Gate 9");
  });

  it("keeps an answer whose quote is in the venue data", async () => {
    const quote = facility.name.en;
    const reply = await runAgent({ ...base, venue }, deps({ grounded: true, answerEn: "It's here.", citations: [{ kind: "venue", refId: facility.id, quote }] }));
    expect(reply.grounded).toBe(true);
    expect(reply.citations[0].quote).toBe(quote);
    expect(reply.staffPhrase).toBeUndefined();
  });

  it("drops a made-up quote and gives a staff phrase instead", async () => {
    const reply = await runAgent({ ...base, venue }, deps({ grounded: true, answerEn: "Gate 9.", citations: [{ kind: "venue", refId: facility.id, quote: "Gate 9 is open all night" }], staffPhrase: { ko: "화장실 어디예요?", en: "Where is the restroom?" } }));
    expect(reply.grounded).toBe(false);
    expect(reply.staffPhrase?.ko).toBe("화장실 어디예요?");
  });

  it("asks for the seat before answering when the fan has not chosen one", async () => {
    const d = deps({ ask: "seat" });
    const reply = await runAgent({ ...base, fan: undefined, venue }, d);
    expect(reply.ask).toBe("seat");
    expect(reply.text).toBe(ASK_SEAT_EN);
    expect(d.agent).toHaveBeenCalled();
  });

  const standing = { ...base, venue, fan: { seat: "standing" as const, goodsPreordered: null } };

  it("routes urgent restroom requests directly to nearby restrooms", async () => {
    const d = deps({});
    const reply = await runAgent({ ...standing, messages: [{ role: "fan", text: "i have to pee badly" }] }, d);
    expect(d.agent).not.toHaveBeenCalled();
    expect(reply.ask).toBeUndefined();
    expect(reply).toMatchObject({ action: "nearby", query: "restroom" });
  });

  it.each([
    "다음 수열에서 빈칸에 들어갈 숫자는 무엇일까요?\n2, 6, 12, 20, 30, ( ? )",
    "2, 6, 12, 20, 30, ?",
    "What is the next term in this sequence?",
  ])("redirects math puzzles without requesting ticket data: %s", async (text) => {
    const d = deps({ ask: "standing_number" });
    const reply = await runAgent({ ...standing, pendingQuestion: ASK_STANDING_EN,
      messages: [{ role: "agent", text: ASK_STANDING_EN }, { role: "fan", text }] }, d);
    expect(reply.status).toBe("scope");
    expect(reply.ask).toBeUndefined();
    expect(reply.fan.standingNumber).toBeUndefined();
    expect(d.agent).not.toHaveBeenCalled();
  });

  it.each(["I'm thirsty", "Where can I buy merch?", "I lost my phone", "I feel sick",
    "Who wrote Hamlet?", "Where should I line up for merch?"])(
    "ignores an irrelevant entry number request for %s", async (text) => {
      const d = deps({ ask: "standing_number" });
      const reply = await runAgent({ ...standing, messages: [{ role: "fan", text }] }, d);
      expect(d.agent).toHaveBeenCalled();
      expect(reply.ask).toBeUndefined();
    });

  it.each(["Where should I line up?", "When can I enter?", "스탠딩 입장 시간이 언제예요?"])("allows a number-dependent follow-up for %s", async (text) => {
    const reply = await runAgent({ ...standing, messages: [{ role: "fan", text }] }, deps({ ask: "standing_number" }));
    expect(reply.ask).toBe("standing_number");
    expect(reply.text).toBe(ASK_STANDING_EN);
  });

  it("takes a standing number only if the fan wrote it", async () => {
    const fan = { seat: "standing" as const, goodsPreordered: null, standingNumber: undefined };
    const said = await runAgent({ ...base, fan, messages: [{ role: "agent", text: ASK_STANDING_EN }, { role: "fan", text: "My number is 312" }], venue }, deps({ fanUpdate: { seat: "none", standingNumber: 312 } }));
    expect(said.fan.standingNumber).toBe(312);
    const invented = await runAgent({ ...base, fan: { ...fan, standingNumber: 5 }, messages: [{ role: "fan", text: "hi" }], venue }, deps({ fanUpdate: { seat: "none", standingNumber: 999 } }));
    expect(invented.fan.standingNumber).toBe(5);
  });

  it("lets the notice tool add evidence the answer can cite", async () => {
    const d = deps({ grounded: true, answerEn: "Mobile only.", citations: [{ kind: "official_notice", refId: "n1", quote: "모바일로만 수령" }] }, async (tools) => {
      await tools.find((t) => t.name === "search_official_notices")!.run({});
    });
    const reply = await runAgent({ ...base, venue }, d);
    expect(reply.grounded).toBe(true);
    expect(reply.foundNotices.map((n) => n.id)).toEqual(["n1"]);
  });

  it("searches official goods notices before generating an MD answer", async () => {
    const d = deps({});
    await runAgent({ ...base, venue, fan: { seat: "reserved", goodsPreordered: null, visitDate: "2026-12-20" }, messages: [{ role: "fan", text: "Where can I buy MD and what is sold?" }] }, d);
    expect(d.findNotices).toHaveBeenCalledWith(expect.objectContaining({
      artist: "DAY6",
      dates: ["2026-12-20"],
      requestedTopic: "goods",
    }), "2026-12-12T05:00:00Z");
  });

  it("uses the date the fan chose when resuming an MD question", async () => {
    const d = deps({});
    await runAgent({
      ...base,
      venue,
      dates: ["2026-12-19", "2026-12-20"],
      fan: { seat: "reserved", goodsPreordered: null, visitDate: "2026-12-20" },
      messages: [
        { role: "fan", text: "Where can I buy MD?" },
        { role: "agent", text: "Which date are you attending?" },
        { role: "fan", text: "2026-12-20" },
      ],
    }, d);
    expect(d.findNotices).toHaveBeenCalledWith(expect.objectContaining({
      dates: ["2026-12-20"],
      requestedTopic: "goods",
    }), "2026-12-12T05:00:00Z");
  });

  it("uses the ticket page's mobile-only rule instead of asking how the ticket is delivered", async () => {
    const d = deps({ grounded: true, answerEn: "This event uses mobile tickets only; on-site pickup is not available.", citations: [
      { kind: "official_notice", refId: mobileOnlyTicketNotice.id, quote: mobileOnlyQuote },
    ] });
    const reply = await runAgent({
      ...base,
      venue,
      noticeUrl: mobileOnlyTicketNotice.url,
      officialNotices: [mobileOnlyTicketNotice],
      messages: [{ role: "fan", text: "Ticket pickup" }],
    }, d);
    expect(reply.ask).toBeUndefined();
    expect(reply.grounded).toBe(true);
    expect(reply.citations[0].refId).toBe(mobileOnlyTicketNotice.id);
    expect(d.readPage).not.toHaveBeenCalled();
  });

  it("reads only allowed ticket pages", async () => {
    let out = "";
    const d = deps({}, async (tools) => {
      out = await tools.find((t) => t.name === "read_ticket_page")!.run({ url: "https://evil.example.com/x" });
    });
    await runAgent({ ...base, venue }, d);
    expect(d.readPage).not.toHaveBeenCalled();
    expect(out).toMatch(/isn't a ticket page/);
  });
});
