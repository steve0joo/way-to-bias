import { collectAlerts } from "@/lib/alerts/collectAlerts";
import { apiErrorResponse } from "@/lib/http/apiError";
import { LlmError } from "@/lib/llm/claude";
import { serveMock } from "@/lib/mock/serveMock";
import { getVenue } from "@/lib/venues";
import { fetchTweetImage, XApiError, type TweetImage, type XUser } from "@/lib/x/client";
import { serverXClient } from "@/lib/x/serverClient";
import alerts from "@/mocks/alerts.json";
import type { VenueId } from "@/types/contracts";

export const maxDuration = 30;

const users = new Map<string, XUser>();
const ALERTS_DOWN = "Couldn't check for new posts.";
const MAX_CACHED_IMAGES = 50;
const images = new Map<string, Promise<TweetImage | null>>();

function loadImage(url: string): Promise<TweetImage | null> {
  const hit = images.get(url);
  if (hit) return hit;
  if (images.size >= MAX_CACHED_IMAGES) images.delete(images.keys().next().value as string);
  const loading = fetchTweetImage(url, fetch);
  images.set(url, loading);
  return loading;
}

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
    return Response.json(await collectAlerts({ handle, since, now: new Date() }, { client: serverXClient(), users, loadImage }));
  } catch (e) {
    if (e instanceof XApiError || e instanceof LlmError) return apiErrorResponse(e.code, ALERTS_DOWN, { retryable: e.retryable });
    return apiErrorResponse("INTERNAL", ALERTS_DOWN, { retryable: true });
  }
}
