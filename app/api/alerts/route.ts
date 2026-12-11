import { collectAlerts } from "@/lib/alerts/collectAlerts";
import { apiErrorResponse } from "@/lib/http/apiError";
import { LlmError } from "@/lib/llm/claude";
import { serveMock } from "@/lib/mock/serveMock";
import { getVenue } from "@/lib/venues";
import { XApiError, type XUser } from "@/lib/x/client";
import { serverXClient } from "@/lib/x/serverClient";
import alerts from "@/mocks/alerts.json";
import type { VenueId } from "@/types/contracts";

export const maxDuration = 30;

const users = new Map<string, XUser>();
const ALERTS_DOWN = "Couldn't check for new posts.";

export async function GET(req: Request) {
  return serveMock(req, { default: alerts }) ?? check(req);
}

async function check(req: Request): Promise<Response> {
  const params = new URL(req.url).searchParams;
  const handle = params.get("handle")?.trim();
  const since = params.get("since")?.trim() ?? "";
  if (!handle) return apiErrorResponse("BAD_INPUT", "Missing account handle.");
  if (Number.isNaN(Date.parse(since))) return apiErrorResponse("BAD_INPUT", "Missing or invalid since time.");
  if (!getVenue(params.get("venueId") as VenueId)) return apiErrorResponse("BAD_INPUT", "Unknown venue.");

  try {
    return Response.json(await collectAlerts({ handle, since, now: new Date() }, { client: serverXClient(), users }));
  } catch (e) {
    if (e instanceof XApiError || e instanceof LlmError) return apiErrorResponse(e.code, ALERTS_DOWN, { retryable: e.retryable });
    return apiErrorResponse("INTERNAL", ALERTS_DOWN, { retryable: true });
  }
}
