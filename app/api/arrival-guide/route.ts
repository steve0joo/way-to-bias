import { buildGuide } from "@/lib/guide/buildGuide";
import { apiErrorResponse } from "@/lib/http/apiError";
import { rejectOverQuota } from "@/lib/http/rateLimit";
import { LlmError } from "@/lib/llm/claude";
import { serveMock } from "@/lib/mock/serveMock";
import { fetchNotice, isAllowedNoticeUrl, type NoticePage, UNSUPPORTED_TICKET_SITE } from "@/lib/notice/client";
import { readNoticeBodies } from "@/lib/notices/readBodies";
import { validNotices } from "@/lib/notices/verify";
import { getVenue } from "@/lib/venues";
import { matchingEventId, readConcert, venueForEvent } from "@/lib/venues/concert";
import guide from "@/mocks/guide.json";
import followUp from "@/mocks/guide.follow_up.json";
import type { FanProfile, GuideRequest, KoText, SeatType, VenueId, XPost } from "@/types/contracts";

export const maxDuration = 30;

const SEATS: SeatType[] = ["standing", "reserved", "unknown"];
const HELP_PHRASE: KoText = { ko: "제 대기줄은 어디예요?", en: "Where is my line?" };

export async function POST(req: Request) {
  return serveMock(req, { default: guide, follow_up: followUp }) ?? rejectOverQuota(req, Date.now(), HELP_PHRASE) ?? plan(req);
}

async function plan(req: Request): Promise<Response> {
  const body = ((await req.json().catch(() => null)) ?? {}) as Partial<GuideRequest>;
  const venue = getVenue(body.venueId as VenueId);
  if (!venue) return apiErrorResponse("BAD_INPUT", "Unknown venue.");

  const concert = readConcert(venue.id, body);
  const { noticeUrl } = concert;
  if (noticeUrl && !isAllowedNoticeUrl(noticeUrl)) return apiErrorResponse("BAD_INPUT", UNSUPPORTED_TICKET_SITE);

  try {
    const officialNotices = validNotices(body.officialNotices, noticeUrl);
    const [notice, noticeBodies] = await Promise.all([noticeUrl ? readNotice(noticeUrl) : undefined, readNoticeBodies(officialNotices)]);
    const result = await buildGuide({
      venue: venueForEvent(venue, matchingEventId(venue, concert)),
      concert,
      profile: cleanProfile(body.profile),
      officialPosts: validPosts(body.officialPosts),
      officialNotices,
      noticeBodies,
      notice,
    });
    return Response.json(result);
  } catch (e) {
    if (e instanceof LlmError) {
      return apiErrorResponse(e.code, "Couldn't plan your way in right now.", { retryable: e.retryable, staffPhrase: HELP_PHRASE });
    }
    return apiErrorResponse("INTERNAL", "Something went wrong. Please try again.", { retryable: true, staffPhrase: HELP_PHRASE });
  }
}

function cleanProfile(raw: unknown): FanProfile {
  const p = (raw ?? {}) as Partial<FanProfile>;
  const profile: FanProfile = {
    seat: SEATS.includes(p.seat as SeatType) ? (p.seat as SeatType) : "unknown",
    goodsPreordered: typeof p.goodsPreordered === "boolean" ? p.goodsPreordered : null,
  };
  if (typeof p.wantsGoods === "boolean") profile.wantsGoods = p.wantsGoods;
  return profile;
}

async function readNotice(url: string): Promise<NoticePage | "unavailable"> {
  try {
    return await fetchNotice(url);
  } catch {
    return "unavailable";
  }
}

function validPosts(raw: unknown): XPost[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (p): p is XPost =>
        typeof p?.id === "string" &&
        typeof p?.handle === "string" &&
        typeof p?.text === "string" &&
        typeof p?.createdAt === "string" &&
        typeof p?.url === "string" &&
        p.url.startsWith("https://x.com/"),
    )
    .slice(0, 20);
}
