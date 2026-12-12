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

  it("asks a standing fan for the number once", async () => {
    const reply = await runAgent({ ...base, fan: { seat: "standing", goodsPreordered: null }, venue }, deps({}));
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
