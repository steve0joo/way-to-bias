import { apiErrorResponse } from "@/lib/http/apiError";
import { LlmError } from "@/lib/llm/claude";
import { serveMock } from "@/lib/mock/serveMock";
import { isAllowedNoticeUrl } from "@/lib/notice/client";
import { findNotices } from "@/lib/notices/findNotices";
import { getVenue } from "@/lib/venues";
import notices from "@/mocks/notices.json";
import type { NoticesRequest, VenueId } from "@/types/contracts";

export const maxDuration = 60;

const NOT_FOUND = "Couldn't find official notices.";
const MAX_TEXT = 200;

export async function POST(req: Request) {
  return serveMock(req, { default: notices }) ?? find(req);
}

async function find(req: Request): Promise<Response> {
  const body = ((await req.json().catch(() => null)) ?? {}) as Partial<NoticesRequest>;
  const venue = getVenue(body.venueId as VenueId);
  if (!venue) return apiErrorResponse("BAD_INPUT", "Unknown venue.");

  const noticeUrl = text(body.noticeUrl);
  try {
    const found = await findNotices(
      {
        venue,
        artist: text(body.artist),
        eventTitle: text(body.eventTitle),
        dates: Array.isArray(body.dates) ? body.dates.filter((d): d is string => typeof d === "string").slice(0, 10) : [],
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

function text(v: unknown): string | undefined {
  if (typeof v !== "string") return undefined;
  const t = v.trim().slice(0, MAX_TEXT);
  return t || undefined;
}
