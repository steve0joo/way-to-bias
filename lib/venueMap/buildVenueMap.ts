import { distanceM } from "@/lib/geo/geo";
import type { Facility, Venue, VenueMapPin, VenueMapResult } from "@/types/contracts";

export const MAX_PIN_DISTANCE_M = 1500;

const KAKAO_PLACE_URL = /^https?:\/\/place\.map\.kakao\.com\//;

type KakaoDoc = { place_name?: unknown; x?: unknown; y?: unknown; place_url?: unknown };

export function pickPin(facility: Facility, venue: Venue, raw: unknown): VenueMapPin | null {
  const docs = (raw as { documents?: KakaoDoc[] } | null)?.documents;
  if (!Array.isArray(docs)) return null;
  for (const d of docs) {
    const lat = Number(d.y);
    const lng = Number(d.x);
    if (typeof d.place_name !== "string" || !Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    const location = { lat, lng };
    if (distanceM(venue.location, location) > MAX_PIN_DISTANCE_M) continue;
    return {
      facilityId: facility.id,
      kind: facility.kind,
      name: facility.name,
      location,
      placeName: d.place_name,
      ...(typeof d.place_url === "string" && KAKAO_PLACE_URL.test(d.place_url) ? { placeUrl: d.place_url } : {}),
    };
  }
  return null;
}

export async function buildVenueMap(venue: Venue, search: (query: string) => Promise<unknown>): Promise<VenueMapResult> {
  const placed = venue.facilities.filter((f) => f.mapQuery);
  const found = await Promise.all(
    placed.map(async (f) => {
      try {
        return pickPin(f, venue, await search(f.mapQuery as string));
      } catch {
        return null;
      }
    }),
  );
  return {
    venueId: venue.id,
    center: venue.location,
    pins: found.filter((p): p is VenueMapPin => p !== null),
    missing: placed.filter((_, i) => found[i] === null).map((f) => f.id),
  };
}
