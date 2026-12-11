import { describe, expect, it } from "vitest";
import { verifyCitations, type QaDraft } from "./verifyCitations";
import { posts, venue } from "./fixture.test-data";

const draft = (o: Partial<QaDraft>): QaDraft => ({
  grounded: true,
  answerEn: "The restroom is on the left side of Exit 3.",
  citations: [{ kind: "venue", refId: "kspo-restroom-exit3", quote: "올림픽공원역 3번 출구 왼편" }],
  staffPhrase: { ko: "화장실이 어디예요?", en: "Where is the restroom?" },
  ...o,
});

describe("verifyCitations", () => {
  it("keeps a venue citation whose quote is in that facility and adds its source url", () => {
    const r = verifyCitations(draft({}), venue, posts);
    expect(r.grounded).toBe(true);
    expect(r.citations).toEqual([
      { kind: "venue", refId: "kspo-restroom-exit3", quote: "올림픽공원역 3번 출구 왼편", url: "https://example.org/map" },
    ]);
    expect(r.staffPhrase).toBeUndefined();
  });

  it("removes a citation with an unknown refId", () => {
    const r = verifyCitations(draft({ citations: [{ kind: "venue", refId: "kspo-locker-9", quote: "화장실" }] }), venue, posts);
    expect(r.grounded).toBe(false);
    expect(r.citations).toEqual([]);
  });

  it("accepts x_post citations only for posts sent with the request", () => {
    const ok = verifyCitations(draft({ citations: [{ kind: "x_post", refId: "111", quote: "오전 11시에 엽니다" }] }), venue, posts);
    expect(ok.citations[0]).toMatchObject({ refId: "111", url: "https://x.com/demo_official/status/111" });
    const missing = verifyCitations(draft({ citations: [{ kind: "x_post", refId: "111", quote: "오전 11시에 엽니다" }] }), venue, []);
    expect(missing.grounded).toBe(false);
  });

  it("does not let a venue refId pass as an x_post or the other way", () => {
    const r = verifyCitations(draft({ citations: [{ kind: "x_post", refId: "kspo-restroom-exit3", quote: "3번 출구" }] }), venue, posts);
    expect(r.citations).toEqual([]);
  });

  it("removes a citation whose quote is not in the referenced data", () => {
    const r = verifyCitations(draft({ citations: [{ kind: "venue", refId: "kspo-restroom-exit3", quote: "2층 4번 게이트" }] }), venue, posts);
    expect(r.grounded).toBe(false);
  });

  it("checks goods and event text too", () => {
    const r = verifyCitations(
      draft({
        citations: [
          { kind: "venue", refId: "demo-lightstick", quote: "공식 응원봉" },
          { kind: "venue", refId: "demo-2026-seoul", quote: "2026-12-12" },
        ],
      }),
      venue,
      posts,
    );
    expect(r.citations.map((c) => c.refId)).toEqual(["demo-lightstick", "demo-2026-seoul"]);
    expect(r.citations[0].url).toBe("https://example.org/ticket");
  });

  it("drops duplicate citations", () => {
    const c = { kind: "venue" as const, refId: "kspo-restroom-exit3", quote: "3번 출구" };
    expect(verifyCitations(draft({ citations: [c, c] }), venue, posts).citations).toHaveLength(1);
  });

  it("turns an answer with no surviving citation into grounded false with a staff phrase", () => {
    const r = verifyCitations(draft({ citations: [] }), venue, posts);
    expect(r).toEqual({
      grounded: false,
      answerEn: "I don't have that in the venue info. Show this to staff.",
      citations: [],
      staffPhrase: { ko: "화장실이 어디예요?", en: "Where is the restroom?" },
    });
  });

  it("keeps grounded false when the model said so, even with citations", () => {
    const r = verifyCitations(draft({ grounded: false }), venue, posts);
    expect(r.grounded).toBe(false);
    expect(r.citations).toEqual([]);
  });

  it("uses a fallback staff phrase when the model gave none", () => {
    const r = verifyCitations(draft({ citations: [], staffPhrase: { ko: " ", en: "" } }), venue, posts);
    expect(r.staffPhrase?.ko).toBeTruthy();
    expect(r.staffPhrase?.en).toBeTruthy();
  });
});

describe("verifyCitations with official notices", () => {
  const notice = {
    id: "weverse:boynextdoor:35805",
    url: "https://weverse.io/boynextdoor/notice/35805",
    title: "IN SEOUL Announcement",
    category: "entry" as const,
    quotes: ["본인 확인은 얼굴패스와 IN-PASS로 진행됩니다."],
    foundAt: "2026-12-12T03:00:00.000Z",
  };

  it("keeps a quote found in a saved notice and links to that notice", () => {
    const r = verifyCitations(
      draft({ citations: [{ kind: "official_notice", refId: notice.id, quote: "얼굴패스와 IN-PASS" }] }),
      venue,
      posts,
      undefined,
      [notice],
    );
    expect(r.grounded).toBe(true);
    expect(r.citations).toEqual([{ kind: "official_notice", refId: notice.id, quote: "얼굴패스와 IN-PASS", url: notice.url }]);
  });

  it("drops a quote that is not in the notice and a notice that was not sent", () => {
    const wrong = verifyCitations(
      draft({ citations: [{ kind: "official_notice", refId: notice.id, quote: "신분증 없이 입장" }] }),
      venue,
      posts,
      undefined,
      [notice],
    );
    expect(wrong.grounded).toBe(false);
    const missing = verifyCitations(
      draft({ citations: [{ kind: "official_notice", refId: notice.id, quote: "얼굴패스" }] }),
      venue,
      posts,
    );
    expect(missing.grounded).toBe(false);
  });
});

describe("verifyCitations with the joined item text", () => {
  it("accepts a quote copied across the parts the model saw joined with ' / '", () => {
    const quote = "화장실 / Restroom / 올림픽공원역 3번 출구 왼편";
    const r = verifyCitations(draft({ citations: [{ kind: "venue", refId: "kspo-restroom-exit3", quote }] }), venue, posts);
    expect(r.grounded).toBe(true);
    expect(r.citations[0].quote).toBe(quote);
  });

  it("still rejects text that is in no part and not in the joined text", () => {
    const r = verifyCitations(draft({ citations: [{ kind: "venue", refId: "kspo-restroom-exit3", quote: "Restroom / 2층" }] }), venue, posts);
    expect(r.grounded).toBe(false);
  });
});
