import { describe, expect, it } from "vitest";
import { buildSignals, formatFollowers } from "./signals";

const base = { handle: "BOYNEXTDOOR_KOZ", posterHandles: [], venueHandles: [], recentPostCount: 0, verifiedType: "unknown" as const, followers: null };

describe("buildSignals", () => {
  it("포스터에 핸들이 있으면 (대소문자·@ 무시)", () => {
    expect(buildSignals({ ...base, posterHandles: ["@boynextdoor_koz"] })).toEqual(["Handle appears on the poster"]);
  });

  it("공연장 데이터에 핸들이 있으면", () => {
    expect(buildSignals({ ...base, venueHandles: ["BOYNEXTDOOR_KOZ"] })).toEqual(["Listed in this show's venue data"]);
  });

  it("최근 글이 있으면", () => {
    expect(buildSignals({ ...base, recentPostCount: 2 })).toEqual(["Recent posts found by X search"]);
  });

  it("배지·팔로워는 응답에 있을 때만 문장이 생긴다", () => {
    expect(buildSignals({ ...base, verifiedType: "business", followers: 2_100_000 })).toEqual([
      "Gold checkmark (business)",
      "2.1M followers",
    ]);
    expect(buildSignals({ ...base, verifiedType: "government" })).toEqual(["Gray checkmark (government)"]);
    expect(buildSignals({ ...base, verifiedType: "blue" })).toEqual(["Blue checkmark"]);
    expect(buildSignals({ ...base, verifiedType: "none" })).toEqual([]);
    expect(buildSignals(base)).toEqual([]);
  });

  it("순서: 포스터 → 공연장 데이터 → 최근 글 → 배지 → 팔로워", () => {
    expect(
      buildSignals({ ...base, posterHandles: ["BOYNEXTDOOR_KOZ"], venueHandles: ["BOYNEXTDOOR_KOZ"], recentPostCount: 1, verifiedType: "business", followers: 950 }),
    ).toEqual([
      "Handle appears on the poster",
      "Listed in this show's venue data",
      "Recent posts found by X search",
      "Gold checkmark (business)",
      "950 followers",
    ]);
  });
});

describe("formatFollowers", () => {
  it.each([
    [0, "0 followers"],
    [1, "1 follower"],
    [999, "999 followers"],
    [1_000, "1K followers"],
    [12_345, "12.3K followers"],
    [2_100_000, "2.1M followers"],
    [10_000_000, "10M followers"],
  ])("%d → %s", (n, s) => expect(formatFollowers(n)).toBe(s));
});
