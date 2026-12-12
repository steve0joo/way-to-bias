import { apiErrorResponse } from "@/lib/http/apiError";
import { LlmError } from "@/lib/llm/claude";
import { serveMock } from "@/lib/mock/serveMock";
import { isAllowedNoticeUrl } from "@/lib/notice/client";
import { findNotices } from "@/lib/notices/findNotices";
import { getVenue } from "@/lib/venues";
import { readConcert } from "@/lib/venues/concert";
import notices from "@/mocks/notices.json";
import type { NoticesRequest, VenueId } from "@/types/contracts";

export const maxDuration = 60;

const NOT_FOUND = "Couldn't find official notices.";

export async function POST(req: Request) {
  return serveMock(req, { default: notices }) ?? find(req);
}

async function find(req: Request): Promise<Response> {
  const body = ((await req.json().catch(() => null)) ?? {}) as Partial<NoticesRequest>;
  const venue = getVenue(body.venueId as VenueId);
  if (!venue) return apiErrorResponse("BAD_INPUT", "Unknown venue.");

  const { artist, eventTitle, dates, noticeUrl } = readConcert(venue.id, body);
  try {
    const found = await findNotices(
      {
        venue,
        artist, eventTitle, dates,
        noticeUrl: noticeUrl && isAllowedNoticeUrl(noticeUrl) ? noticeUrl : undefined,
      },
      new Date().toISOString(),
    );
    return Response.json({ notices: found });
  } catch (e) {
    if (e instanceof LlmError) return apiErrorResponse(e.code, NOT_FOUND, { retryable: e.retryable });
    return apiErrorResponse("INTERNAL", NOT_FOUND, { retryable: true });
  }
}
