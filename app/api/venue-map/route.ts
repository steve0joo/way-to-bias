import { upstreamApiError } from "@/lib/directions/upstreamError";
import { apiErrorResponse } from "@/lib/http/apiError";
import { serveMock } from "@/lib/mock/serveMock";
import { searchKeyword } from "@/lib/places/client";
import { buildVenueMap } from "@/lib/venueMap/buildVenueMap";
import { getVenue } from "@/lib/venues";
import venueMap from "@/mocks/venue-map.json";
import type { VenueId, VenueMapResult } from "@/types/contracts";

const CACHE_MS = 10 * 60 * 1000;
const cache = new Map<VenueId, { at: number; map: VenueMapResult }>();

export async function GET(req: Request) {
  return serveMock(req, { default: venueMap }) ?? load(req);
}

async function load(req: Request): Promise<Response> {
  const venue = getVenue(new URL(req.url).searchParams.get("venueId") as VenueId);
  if (!venue) return apiErrorResponse("BAD_INPUT", "Unknown venue.");
  const restKey = process.env.KAKAO_REST_KEY;
  if (!restKey) return apiErrorResponse("INTERNAL", "The venue map isn't set up on the server.");

  const hit = cache.get(venue.id);
  if (hit && Date.now() - hit.at < CACHE_MS) return Response.json(hit.map);
  try {
    const map = await buildVenueMap(venue, (query) => searchKeyword(query, { restKey, fetch }));
    if (map.pins.length > 0) cache.set(venue.id, { at: Date.now(), map });
    return Response.json(map);
  } catch (e) {
    return upstreamApiError(e);
  }
}
