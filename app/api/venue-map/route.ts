import { upstreamApiError } from "@/lib/directions/upstreamError";
import { apiErrorResponse } from "@/lib/http/apiError";
import { serveMock } from "@/lib/mock/serveMock";
import { searchKeyword } from "@/lib/places/client";
import { buildVenueMap } from "@/lib/venueMap/buildVenueMap";
import { getVenue } from "@/lib/venues";
import { venueForEvent } from "@/lib/venues/concert";
import venueMap from "@/mocks/venue-map.json";
import type { VenueId, VenueMapResult } from "@/types/contracts";

const CACHE_MS = 10 * 60 * 1000;
const cache = new Map<string, { at: number; map: VenueMapResult }>();

export async function GET(req: Request) {
  return serveMock(req, { default: venueMap }) ?? load(req);
}

async function load(req: Request): Promise<Response> {
  const params = new URL(req.url).searchParams;
  const data = getVenue(params.get("venueId") as VenueId);
  if (!data) return apiErrorResponse("BAD_INPUT", "Unknown venue.");
  const eventId = data.events.find((e) => e.id === params.get("eventId"))?.id;
  const venue = venueForEvent(data, eventId);
  const key = JSON.stringify([venue.id, eventId]);
  const restKey = process.env.KAKAO_REST_KEY;
  if (!restKey) return apiErrorResponse("INTERNAL", "The venue map isn't set up on the server.");

  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return Response.json(hit.map);
  try {
    const map = await buildVenueMap(venue, (query) => searchKeyword(query, { restKey, fetch }));
    if (map.pins.length > 0) cache.set(key, { at: Date.now(), map });
    return Response.json(map);
  } catch (e) {
    return upstreamApiError(e);
  }
}
