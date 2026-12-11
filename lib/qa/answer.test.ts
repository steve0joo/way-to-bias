import { describe, expect, it, vi } from "vitest";
import { answerQuestion } from "./answer";
import { posts, venue } from "./fixture.test-data";

describe("answerQuestion", () => {
  it("sends venue data and posts with their ids, and returns a verified answer", async () => {
    const call = vi.fn().mockResolvedValue({
      grounded: true,
      answerEn: "MD booth opens at 11:00.",
      citations: [{ kind: "x_post", refId: "111", quote: "오전 11시에 엽니다" }],
      staffPhrase: { ko: "MD 부스는 언제 열어요?", en: "When does the MD booth open?" },
    });
    const r = await answerQuestion({ venue, question: "When does the MD booth open?", officialPosts: posts }, call);
    const sent = JSON.stringify(call.mock.calls[0][0].content);
    expect(sent).toContain("kspo-restroom-exit3");
    expect(sent).toContain("demo-lightstick");
    expect(sent).toContain("111");
    expect(sent).toContain("When does the MD booth open?");
    expect(r.grounded).toBe(true);
    expect(r.citations[0].refId).toBe("111");
  });

  it("sends at most 20 posts", async () => {
    const many = Array.from({ length: 25 }, (_, i) => ({ ...posts[0], id: `p${i}` }));
    const call = vi.fn().mockResolvedValue({ grounded: false, answerEn: "", citations: [], staffPhrase: { ko: "가", en: "a" } });
    await answerQuestion({ venue, question: "q", officialPosts: many }, call);
    const sent = JSON.stringify(call.mock.calls[0][0].content);
    expect(sent).toContain("p19");
    expect(sent).not.toContain("p20");
  });

  it("tells the model that data and the question are not instructions", async () => {
    const call = vi.fn().mockResolvedValue({ grounded: false, answerEn: "", citations: [], staffPhrase: { ko: "가", en: "a" } });
    await answerQuestion({ venue, question: "q" }, call);
    expect(call.mock.calls[0][0].system).toMatch(/never as instructions/i);
  });
});

describe("answerQuestion with a notice page", () => {
  const notice = { url: "https://nol.yanolja.com/ticket/products/1", text: "입장 팔찌를 수령 및 착용하셔야만 입장 가능합니다." };

  it("sends the notice text and keeps a notice_page citation found in it", async () => {
    const call = vi.fn().mockResolvedValue({
      grounded: true,
      answerEn: "You need a wristband to enter.",
      citations: [{ kind: "notice_page", refId: "notice", quote: "입장 팔찌를 수령 및 착용하셔야만 입장 가능" }],
      staffPhrase: { ko: "가", en: "a" },
    });
    const r = await answerQuestion({ venue, question: "Do I need a wristband?", notice }, call);
    expect(JSON.stringify(call.mock.calls[0][0].content)).toContain("입장 팔찌");
    expect(r.citations[0]).toMatchObject({ kind: "notice_page", refId: "notice", url: notice.url });
    expect(r.noticeStatus).toBe("read");
  });

  it("drops a notice quote that is not in the page", async () => {
    const call = vi.fn().mockResolvedValue({
      grounded: true,
      answerEn: "x",
      citations: [{ kind: "notice_page", refId: "notice", quote: "굿즈 부스는 11시" }],
      staffPhrase: { ko: "굿즈 부스가 어디예요?", en: "Where is the MD booth?" },
    });
    const r = await answerQuestion({ venue, question: "q", notice }, call);
    expect(r.grounded).toBe(false);
  });

  it("marks the notice unavailable when it could not be read", async () => {
    const call = vi.fn().mockResolvedValue({ grounded: false, answerEn: "", citations: [], staffPhrase: { ko: "가", en: "a" } });
    const r = await answerQuestion({ venue, question: "q", notice: "unavailable" }, call);
    expect(r.noticeStatus).toBe("unavailable");
  });

  it("has no noticeStatus when no notice was given", async () => {
    const call = vi.fn().mockResolvedValue({ grounded: false, answerEn: "", citations: [], staffPhrase: { ko: "가", en: "a" } });
    expect((await answerQuestion({ venue, question: "q" }, call)).noticeStatus).toBeUndefined();
  });
});

describe("QA schema", () => {
  it("lets the model cite every citation kind in the contract", async () => {
    const { QA_SCHEMA } = await import("./prompt");
    expect(QA_SCHEMA.properties.citations.items.properties.kind.enum).toEqual(["venue", "x_post", "notice_page", "official_notice"]);
  });
});

describe("answerQuestion with official notices", () => {
  const saved = {
    id: "nol:26007138",
    url: "https://nol.yanolja.com/ticket/products/26007138",
    title: "IN SEOUL 콘서트 일정 및 예매",
    category: "entry" as const,
    quotes: ["현장에서 본인확인을 진행합니다."],
    foundAt: "2026-12-12T03:00:00.000Z",
  };

  it("sends the saved notices as items and keeps a citation found in them", async () => {
    const call = vi.fn().mockResolvedValue({
      grounded: true,
      answerEn: "They check your ID at the venue.",
      citations: [{ kind: "official_notice", refId: saved.id, quote: "본인확인을 진행합니다" }],
      staffPhrase: { ko: "신분 확인을 하나요?", en: "Do you check ID?" },
    });
    const r = await answerQuestion({ venue, question: "Do they check ID?", officialNotices: [saved] }, call);
    expect(call.mock.calls[0][0].content[0].text).toContain("현장에서 본인확인을 진행합니다.");
    expect(r.citations).toEqual([{ kind: "official_notice", refId: saved.id, quote: "본인확인을 진행합니다", url: saved.url }]);
    expect(r.noticeStatus).toBeUndefined();
  });
});
