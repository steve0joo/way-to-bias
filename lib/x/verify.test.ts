import { describe, expect, it } from "vitest";
import { toCandidate, toPosts } from "./verify";
import type { XTweet, XUser } from "./client";

const user: XUser = {
  id: "9",
  username: "BOYNEXTDOOR_KOZ",
  name: "BOYNEXTDOOR",
  description: "BOYNEXTDOOR Official",
  verified_type: "business",
  public_metrics: { followers_count: 2_100_000 },
  profile_image_url: "https://pbs.twimg.com/a.jpg",
};

describe("toPosts", () => {
  it("X가 바꿔 준 &lt; &gt; &amp; 를 원래 글자로 되돌린다", () => {
    const [p] = toPosts(user, [{ id: "100", text: "&lt;엠버터플라이&gt; MD &amp; 굿즈 &amp;lt;", author_id: "9", created_at: "2026-07-17T01:00:00.000Z" }]);
    expect(p.text).toBe("<엠버터플라이> MD & 굿즈 &lt;");
  });

  it("사진 주소가 있으면 imageUrls로 옮긴다", () => {
    const [p] = toPosts(user, [{ id: "100", text: "MD", author_id: "9", created_at: "2026-07-17T01:00:00.000Z", attachments: { media_keys: ["3_1"] }, image_urls: ["https://pbs.twimg.com/media/A.jpg"] }]);
    expect(p.imageUrls).toEqual(["https://pbs.twimg.com/media/A.jpg"]);
    expect(p.hasMedia).toBe(true);
  });

  it("status URL을 username과 id로 만든다", () => {
    const posts = toPosts(user, [{ id: "100", text: "MD", author_id: "9", created_at: "2026-07-17T01:00:00.000Z" }]);
    expect(posts).toEqual([
      {
        id: "100",
        handle: "BOYNEXTDOOR_KOZ",
        text: "MD",
        createdAt: "2026-07-17T01:00:00.000Z",
        url: "https://x.com/BOYNEXTDOOR_KOZ/status/100",
        hasMedia: false,
      },
    ]);
  });

  it("다른 핸들(작성자)의 글은 버린다", () => {
    expect(toPosts(user, [{ id: "1", text: "x", author_id: "8", created_at: "2026-07-17T01:00:00Z" }])).toEqual([]);
  });

  it("id·원문·시각이 없는 글은 버린다", () => {
    const tweets = [
      { text: "no id", author_id: "9", created_at: "2026-07-17T01:00:00Z" },
      { id: "2", author_id: "9", created_at: "2026-07-17T01:00:00Z" },
      { id: "3", text: "no time", author_id: "9" },
      { id: "abc", text: "bad id", author_id: "9", created_at: "2026-07-17T01:00:00Z" },
    ] as XTweet[];
    expect(toPosts(user, tweets)).toEqual([]);
  });

  it("첨부가 있으면 hasMedia true", () => {
    const [p] = toPosts(user, [
      { id: "1", text: "x", author_id: "9", created_at: "2026-07-17T01:00:00Z", attachments: { media_keys: ["m"] } },
    ]);
    expect(p.hasMedia).toBe(true);
  });
});

describe("toCandidate", () => {
  it("배지·팔로워를 응답 값에서 가져오고 최근 글은 최대 3개", () => {
    const tweets = ["1", "2", "3", "4"].map((id) => ({ id, text: id, author_id: "9", created_at: "2026-07-17T01:00:00Z" }));
    const c = toCandidate(user, tweets, []);
    expect(c.userId).toBe("9");
    expect(c.handle).toBe("BOYNEXTDOOR_KOZ");
    expect(c.verifiedType).toBe("business");
    expect(c.followers).toBe(2_100_000);
    expect(c.profileUrl).toBe("https://x.com/BOYNEXTDOOR_KOZ");
    expect(c.avatarUrl).toBe("https://pbs.twimg.com/a.jpg");
    expect(c.recentPosts.map((p) => p.id)).toEqual(["1", "2", "3"]);
  });

  it("verified_type·followers_count가 없으면 unknown/null", () => {
    const c = toCandidate({ id: "1", username: "u", name: "U" }, [], []);
    expect(c.verifiedType).toBe("unknown");
    expect(c.followers).toBeNull();
    expect(c.bio).toBe("");
    expect(c.avatarUrl).toBeNull();
  });

  it("모르는 verified_type은 unknown", () => {
    expect(toCandidate({ ...user, verified_type: "gold-ish" }, [], []).verifiedType).toBe("unknown");
  });

  it("signalsEn을 붙인다", () => {
    expect(toCandidate(user, [], ["Handle appears on the poster"]).signalsEn).toEqual(["Handle appears on the poster"]);
  });
});
