import type { PosterStatus, Venue, VenueId } from "@/types/contracts";

export type VenueAliases = Pick<Venue, "id" | "aliases">;

/**
 * 공연장 하나를 특정하지 못하는 넓은 장소 이름. 포스터에 이것만 있으면 팬에게 확인받는다.
 * 올림픽공원 안에는 KSPO DOME 말고도 핸드볼경기장, 올림픽홀 등이 있다.
 */
const BROAD_NAMES: { names: string[]; candidates: VenueId[] }[] = [
  { names: ["올림픽공원", "Olympic Park"], candidates: ["kspo-dome"] },
];

/** 대소문자·공백·괄호·가운뎃점·구두점을 무시한다 */
export function normalizeVenueText(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s()[\]{}<>·.,'"\-_/]/g, "");
}

export type VenueMatch = { status: PosterStatus; venueId: VenueId | null; candidates: VenueId[] };

export function matchVenue(venueText: string | null, venues: VenueAliases[]): VenueMatch {
  const text = venueText ? normalizeVenueText(venueText) : "";
  if (!text) return { status: "unreadable", venueId: null, candidates: [] };

  const hits = venues
    .filter((v) => v.aliases.some((a) => {
      const alias = normalizeVenueText(a);
      return alias.length > 0 && text.includes(alias);
    }))
    .map((v) => v.id);

  if (hits.length === 1) return { status: "matched", venueId: hits[0], candidates: [] };
  if (hits.length > 1) return { status: "needs_confirmation", venueId: null, candidates: hits };

  const known = new Set(venues.map((v) => v.id));
  const broad = BROAD_NAMES.filter((b) => b.names.some((n) => text.includes(normalizeVenueText(n))))
    .flatMap((b) => b.candidates)
    .filter((id) => known.has(id));
  if (broad.length > 0) {
    return { status: "needs_confirmation", venueId: null, candidates: [...new Set(broad)] };
  }

  return { status: "unsupported_venue", venueId: null, candidates: [] };
}
