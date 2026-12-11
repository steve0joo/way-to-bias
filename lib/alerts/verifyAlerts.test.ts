import { describe, expect, it } from "vitest";
import type { XPost } from "@/types/contracts";
import { verifyAlerts, type AlertDraft } from "./verifyAlerts";

const post = (id: string, text: string, createdAt: string): XPost => ({
  id,
  handle: "demo_official",
  text,
  createdAt,
  url: `https://x.com/demo_official/status/${id}`,
  hasMedia: null,
});

const posts = [
  post("1", "[공지] 공식 MD 현장 판매 부스는 11시에 엽니다", "2026-12-12T10:00:00+09:00"),
  post("2", "입장 게이트 변경 안내: 3번 게이트로 입장", "2026-12-12T10:05:00+09:00"),
  post("3", "오늘도 와주셔서 감사합니다", "2026-12-12T09:00:00+09:00"),
];
const since = "2026-12-12T09:30:00+09:00";

const draft = (o: Partial<AlertDraft>): AlertDraft => ({
  postId: "1",
  category: "goods",
  titleEn: "MD booth opens at 11:00",
  summaryEn: "On-site MD booth opens at 11:00.",
  quote: "공식 MD 현장 판매 부스는 11시에 엽니다",
  ...o,
});

describe("verifyAlerts", () => {
  it("keeps a draft whose quote is in the post text and attaches the post", () => {
    const [a] = verifyAlerts([draft({})], posts, since);
    expect(a).toMatchObject({ id: "1", category: "goods", quote: "공식 MD 현장 판매 부스는 11시에 엽니다" });
    expect(a.post).toEqual(posts[0]);
  });

  it("drops a draft whose quote is not in the post text", () => {
    expect(verifyAlerts([draft({ quote: "MD 판매 취소" })], posts, since)).toEqual([]);
  });

  it("drops an empty quote", () => {
    expect(verifyAlerts([draft({ quote: "  " })], posts, since)).toEqual([]);
  });

  it("drops a category outside the five", () => {
    expect(verifyAlerts([draft({ category: "fan_event" as AlertDraft["category"] })], posts, since)).toEqual([]);
    expect(verifyAlerts([draft({ category: "none" })], posts, since)).toEqual([]);
  });

  it("drops a post created before since", () => {
    expect(verifyAlerts([draft({ postId: "3", quote: "감사합니다" , category: "schedule"})], posts, since)).toEqual([]);
  });

  it("drops a draft for a post id that was not fetched", () => {
    expect(verifyAlerts([draft({ postId: "99" })], posts, since)).toEqual([]);
  });

  it("keeps one alert per post and sorts newest first", () => {
    const out = verifyAlerts(
      [draft({}), draft({}), draft({ postId: "2", category: "entry", quote: "3번 게이트로 입장" })],
      posts,
      since,
    );
    expect(out.map((a) => a.id)).toEqual(["2", "1"]);
  });

  it("trims title, summary and quote", () => {
    const [a] = verifyAlerts([draft({ titleEn: " T ", summaryEn: " S ", quote: " 11시에 엽니다 " })], posts, since);
    expect(a).toMatchObject({ titleEn: "T", summaryEn: "S", quote: "11시에 엽니다" });
  });

  it("drops a draft with an empty title", () => {
    expect(verifyAlerts([draft({ titleEn: "" })], posts, since)).toEqual([]);
  });

  describe("stock", () => {
    const stockPosts = [
      post("1", "[MD 안내] 응원봉 품절, 포토카드 세트 재입고 완료", "2026-12-12T10:00:00+09:00"),
      { ...post("2", "현장 MD 재고 현황 (사진)", "2026-12-12T10:05:00+09:00"), imageUrls: ["https://pbs.twimg.com/media/A.jpg"] },
    ];
    const goods = (postId: string, stock: AlertDraft["stock"]) =>
      draft({ postId, quote: postId === "1" ? "응원봉 품절" : "현장 MD 재고 현황", stock });

    it("keeps text stock whose quote is in the post and names the status", () => {
      const [a] = verifyAlerts(
        [goods("1", [
          { item: "Light stick", status: "sold_out", source: "text", quote: "응원봉 품절" },
          { item: "Photocard set", status: "restocked", source: "text", quote: "포토카드 세트 재입고" },
        ])],
        stockPosts,
        since,
      );
      expect(a.stock).toEqual([
        { item: "Light stick", status: "sold_out", source: "text", quote: "응원봉 품절" },
        { item: "Photocard set", status: "restocked", source: "text", quote: "포토카드 세트 재입고" },
      ]);
    });

    it("drops text stock whose quote is not in the post or has no status word", () => {
      const [a] = verifyAlerts(
        [goods("1", [
          { item: "Hoodie", status: "sold_out", source: "text", quote: "후드티 품절" },
          { item: "Light stick", status: "restocked", source: "text", quote: "응원봉 품절" },
          { item: "Light stick", status: "sold_out", source: "text", quote: "응원봉" },
        ])],
        stockPosts,
        since,
      );
      expect(a.stock).toBeUndefined();
    });

    it("keeps image stock only when the post has images and the read text names the status", () => {
      const [a] = verifyAlerts(
        [goods("2", [
          { item: "Light stick", status: "sold_out", source: "image", quote: "응원봉 SOLD OUT" },
          { item: "Slogan", status: "low", source: "image", quote: "슬로건" },
        ])],
        stockPosts,
        since,
      );
      expect(a.stock).toEqual([{ item: "Light stick", status: "sold_out", source: "image", quote: "응원봉 SOLD OUT" }]);
      const [b] = verifyAlerts(
        [goods("1", [{ item: "Light stick", status: "sold_out", source: "image", quote: "응원봉 품절" }])],
        stockPosts,
        since,
      );
      expect(b.stock).toBeUndefined();
    });

    it("keeps stock only on goods alerts", () => {
      const [a] = verifyAlerts(
        [{ ...goods("1", [{ item: "Light stick", status: "sold_out", source: "text", quote: "응원봉 품절" }]), category: "entry" }],
        stockPosts,
        since,
      );
      expect(a.stock).toBeUndefined();
    });
  });
});
