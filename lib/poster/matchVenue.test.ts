import { describe, expect, it } from "vitest";
import { matchVenue, normalizeVenueText, type VenueAliases } from "./matchVenue";

const venues: VenueAliases[] = [
  { id: "kspo-dome", aliases: ["KSPO DOME", "올림픽체조경기장", "체조경기장", "Olympic Gymnastics Arena"] },
  { id: "gocheok-sky-dome", aliases: ["Gocheok Sky Dome", "고척스카이돔", "고척돔"] },
];

describe("matchVenue", () => {
  it.each([
    ["KSPO DOME", "kspo-dome"],
    ["올림픽 체조경기장", "kspo-dome"],
    ["kspo dome (올림픽공원)", "kspo-dome"],
    ["Gocheok Sky Dome", "gocheok-sky-dome"],
    ["고척 스카이돔", "gocheok-sky-dome"],
  ])("%s → matched %s", (text, id) => {
    expect(matchVenue(text, venues)).toEqual({ status: "matched", venueId: id, candidates: [] });
  });

  it("올림픽공원만 있으면 needs_confirmation", () => {
    expect(matchVenue("올림픽공원", venues)).toEqual({
      status: "needs_confirmation",
      venueId: null,
      candidates: ["kspo-dome"],
    });
  });

  it("두 공연장 이름이 다 있으면 needs_confirmation", () => {
    expect(matchVenue("KSPO DOME / 고척스카이돔", venues).candidates).toEqual(["kspo-dome", "gocheok-sky-dome"]);
  });

  it("Jangchung Arena → unsupported_venue", () => {
    expect(matchVenue("Jangchung Arena", venues).status).toBe("unsupported_venue");
  });

  it.each([null, "", "   "])("장소 글자 없음(%j) → unreadable", (text) => {
    expect(matchVenue(text, venues).status).toBe("unreadable");
  });
});

describe("normalizeVenueText", () => {
  it("대소문자·공백·괄호를 무시한다", () => {
    expect(normalizeVenueText(" KSPO Dome (Seoul) ")).toBe("kspodomeseoul");
  });
});
