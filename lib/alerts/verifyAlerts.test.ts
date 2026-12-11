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
});
