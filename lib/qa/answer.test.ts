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
