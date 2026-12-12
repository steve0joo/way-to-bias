import { apiErrorResponse } from "@/lib/http/apiError";
import { serveMock } from "@/lib/mock/serveMock";
import { getVenue } from "@/lib/venues";
import { XApiError } from "@/lib/x/client";
import { searchAccounts } from "@/lib/x/searchAccounts";
import { serverXClient } from "@/lib/x/serverClient";
import accounts from "@/mocks/x.accounts.json";
import type { VenueId } from "@/types/contracts";

export const maxDuration = 30;

const X_SEARCH_DOWN = "X search isn't responding right now.";

export async function GET(req: Request) {
  return serveMock(req, { default: accounts }) ?? search(req);
}

async function search(req: Request): Promise<Response> {
  const params = new URL(req.url).searchParams;
  const query = params.get("q")?.trim() || undefined;
  const handle = params.get("handle")?.trim() || undefined;
  const venue = getVenue(params.get("venueId") as VenueId);
  if (!venue) return apiErrorResponse("BAD_INPUT", "Unknown venue.");
  if (!query && !handle) return apiErrorResponse("BAD_INPUT", "Type an artist name or an @handle.");

  try {
    const artist = query?.toLowerCase();
    const events = venue.events.filter((event) => event.artist.toLowerCase() === artist);
    return Response.json(await searchAccounts({ query, handle, venue: { ...venue, events } }, serverXClient()));
  } catch (e) {
    if (e instanceof XApiError) return apiErrorResponse(e.code, X_SEARCH_DOWN, { retryable: e.retryable });
    return apiErrorResponse("INTERNAL", X_SEARCH_DOWN, { retryable: true });
  }
}
