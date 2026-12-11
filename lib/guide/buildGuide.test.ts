import { describe, expect, it, vi } from "vitest";
import { venue } from "@/lib/qa/fixture.test-data";
import type { FanProfile, OfficialNotice } from "@/types/contracts";
import { buildGuide, followUpFor, MAX_STEPS } from "./buildGuide";

const notice: OfficialNotice = {
  id: "weverse:boynextdoor:35805",
  url: "https://weverse.io/boynextdoor/notice/35805",
  title: "Entry Guide",
  category: "entry",
  quotes: ["스탠딩 입장은 17시부터 3번 게이트에서 시작합니다.", "현장 MD 판매는 11시 북2문 앞입니다."],
  foundAt: "2026-12-12T03:00:00.000Z",
};
const standing: FanProfile = { seat: "standing", goodsPreordered: false, wantsGoods: true };

describe("followUpFor", () => {
  it("asks the seat first, then whether a fan without a pre-order wants MD", () => {
    expect(followUpFor({ seat: "unknown", goodsPreordered: false })).toBe("seat");
    expect(followUpFor({ seat: "standing", goodsPreordered: false })).toBe("wants_goods");
    expect(followUpFor({ seat: "standing", goodsPreordered: false, wantsGoods: false })).toBeNull();
    expect(followUpFor({ seat: "reserved", goodsPreordered: true })).toBeNull();
    expect(followUpFor({ seat: "reserved", goodsPreordered: null })).toBeNull();
  });
});

describe("buildGuide", () => {
  it("does not call the model while it still has to ask", async () => {
    const call = vi.fn();
    await expect(buildGuide({ venue, profile: { seat: "unknown", goodsPreordered: null } }, call)).resolves.toEqual({
      followUp: "seat",
      steps: [],
      lineFound: true,
    });
    expect(call).not.toHaveBeenCalled();
  });

  it("sends the profile and items, and keeps only steps whose quotes are real", async () => {
    const call = vi.fn().mockResolvedValue({
      lineLocationQuote: "스탠딩 입장은 17시부터 3번 게이트",
      ticketPickupQuote: "",
      steps: [
        { titleEn: "Buy MD first", detailEn: "At the north gate 2 from 11:00.", citations: [{ kind: "official_notice", refId: notice.id, quote: "현장 MD 판매는 11시 북2문 앞" }] },
        { titleEn: "Made up", detailEn: "x", citations: [{ kind: "official_notice", refId: notice.id, quote: "VIP 라운지" }] },
        { titleEn: "Standing line", detailEn: "Gate 3 at 17:00.", citations: [{ kind: "official_notice", refId: notice.id, quote: "스탠딩 입장은 17시부터 3번 게이트" }] },
      ],
      staffPhrase: { ko: "스탠딩 줄이 어디예요?", en: "Where is the standing line?" },
    });
    const g = await buildGuide({ venue, profile: standing, officialNotices: [notice] }, call);
    const sent = call.mock.calls[0][0];
    expect(sent.effort).toBe("medium");
    expect(sent.content[0].text).toContain('"seat":"standing"');
    expect(sent.content[0].text).toContain('"wantsGoods":true');
    expect(sent.content[0].text).toContain("스탠딩 입장은 17시부터");
    expect(g.followUp).toBeNull();
    expect(g.lineFound).toBe(true);
    expect(g.steps.map((s) => s.titleEn)).toEqual(["Buy MD first", "Standing line"]);
    expect(g.steps[0].citations[0]).toEqual({ kind: "official_notice", refId: notice.id, quote: "현장 MD 판매는 11시 북2문 앞", url: notice.url });
    expect(g.staffPhrase).toBeUndefined();
  });

  it("uses an official X post as the source for the line", async () => {
    const post = { id: "777", handle: "xxrw6t", text: "스탠딩 입장은 17시 3번 게이트에서 시작합니다.", createdAt: "2026-12-12T09:00:00+09:00", url: "https://x.com/xxrw6t/status/777", hasMedia: null };
    const call = vi.fn().mockResolvedValue({
      lineLocationQuote: "스탠딩 입장은 17시 3번 게이트",
      ticketPickupQuote: "",
      steps: [{ titleEn: "Standing line", detailEn: "Gate 3 at 17:00.", citations: [{ kind: "x_post", refId: "777", quote: "스탠딩 입장은 17시 3번 게이트" }] }],
      staffPhrase: { ko: "a", en: "b" },
    });
    const g = await buildGuide({ venue, profile: { seat: "standing", goodsPreordered: true }, officialPosts: [post] }, call);
    expect(call.mock.calls[0][0].content[0].text).toContain("스탠딩 입장은 17시 3번 게이트에서");
    expect(g.lineFound).toBe(true);
    expect(g.steps[0].citations[0]).toEqual({ kind: "x_post", refId: "777", quote: "스탠딩 입장은 17시 3번 게이트", url: post.url });
  });

  it("lets a quote come from the notice body the server read", async () => {
    const call = vi.fn().mockResolvedValue({
      lineLocationQuote: "",
      ticketPickupQuote: "",
      steps: [{ titleEn: "MD booth", detailEn: "Plaza.", citations: [{ kind: "official_notice", refId: notice.id, quote: "KSPO DOME 만남의 광장" }] }],
      staffPhrase: { ko: "a", en: "b" },
    });
    const g = await buildGuide({ venue, profile: standing, officialNotices: [notice], noticeBodies: { [notice.id]: "공식 상품 현장 구매 부스 KSPO DOME 만남의 광장" } }, call);
    expect(call.mock.calls[0][0].content[0].text).toContain("공식 상품 현장 구매 부스");
    expect(g.steps).toHaveLength(1);
  });

  it("gives a staff phrase when the line is not in the sources", async () => {
    const call = vi.fn().mockResolvedValue({ lineLocationQuote: "", ticketPickupQuote: "", steps: [], staffPhrase: { ko: "스탠딩 줄이 어디예요?", en: "Where is the standing line?" } });
    const g = await buildGuide({ venue, profile: standing }, call);
    expect(g).toMatchObject({ lineFound: false, steps: [], staffPhrase: { ko: "스탠딩 줄이 어디예요?" } });
  });

  it("treats a guide with no surviving step as not found, and caps the steps", async () => {
    const none = vi.fn().mockResolvedValue({ lineLocationQuote: "x", ticketPickupQuote: "", steps: [{ titleEn: "x", detailEn: "x", citations: [] }], staffPhrase: { ko: "", en: "" } });
    const g = await buildGuide({ venue, profile: standing }, none);
    expect(g.lineFound).toBe(false);
    expect(g.staffPhrase?.ko).toBeTruthy();

    const step = { titleEn: "s", detailEn: "d", citations: [{ kind: "official_notice", refId: notice.id, quote: "스탠딩" }] };
    const many = vi.fn().mockResolvedValue({ lineLocationQuote: "x", ticketPickupQuote: "", steps: Array(8).fill(step), staffPhrase: { ko: "a", en: "b" } });
    expect((await buildGuide({ venue, profile: standing, officialNotices: [notice] }, many)).steps).toHaveLength(MAX_STEPS);
  });

  it("reports whether the ticket page could be read", async () => {
    const call = vi.fn().mockResolvedValue({ lineLocationQuote: "", ticketPickupQuote: "", steps: [], staffPhrase: { ko: "a", en: "b" } });
    expect((await buildGuide({ venue, profile: standing, notice: "unavailable" }, call)).noticeStatus).toBe("unavailable");
    expect((await buildGuide({ venue, profile: standing, notice: { url: "u", text: "t" } }, call)).noticeStatus).toBe("read");
  });
});
