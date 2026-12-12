import { apiErrorResponse } from "@/lib/http/apiError";
import { rejectOverQuota } from "@/lib/http/rateLimit";
import { LlmError } from "@/lib/llm/claude";
import { serveMock } from "@/lib/mock/serveMock";
import { fetchNotice, isAllowedNoticeUrl, type NoticePage, UNSUPPORTED_TICKET_SITE } from "@/lib/notice/client";
import { readNoticeBodies } from "@/lib/notices/readBodies";
import { validNotices } from "@/lib/notices/verify";
import { answerQuestion, MAX_POSTS } from "@/lib/qa/answer";
import { getVenue } from "@/lib/venues";
import { matchingEventId, readConcert, venueForEvent } from "@/lib/venues/concert";
import grounded from "@/mocks/qa.grounded.json";
import ungrounded from "@/mocks/qa.ungrounded.json";
import type { KoText, QaRequest, VenueId, XPost } from "@/types/contracts";

export const maxDuration = 30;

const MAX_QUESTION_CHARS = 500;
const HELP_PHRASE: KoText = { ko: "도움이 필요해요. 안내 데스크가 어디예요?", en: "I need help. Where is the information desk?" };

export async function POST(req: Request) {
  return serveMock(req, { default: grounded, ungrounded }) ?? rejectOverQuota(req, Date.now(), HELP_PHRASE) ?? answer(req);
}

async function answer(req: Request): Promise<Response> {
  const body = ((await req.json().catch(() => null)) ?? {}) as Partial<QaRequest>;
  const venue = getVenue(body.venueId as VenueId);
  const question = typeof body.question === "string" ? body.question.trim() : "";
  if (!venue) return apiErrorResponse("BAD_INPUT", "Unknown venue.");
  if (!question || question.length > MAX_QUESTION_CHARS) return apiErrorResponse("BAD_INPUT", "Please type a shorter question.");

  const concert = readConcert(venue.id, body);
  const { noticeUrl } = concert;
  if (noticeUrl && !isAllowedNoticeUrl(noticeUrl)) return apiErrorResponse("BAD_INPUT", UNSUPPORTED_TICKET_SITE);

  try {
    const officialNotices = validNotices(body.officialNotices, noticeUrl);
    const [notice, noticeBodies] = await Promise.all([noticeUrl ? readNotice(noticeUrl) : undefined, readNoticeBodies(officialNotices)]);
    const answer = await answerQuestion({
      venue: venueForEvent(venue, matchingEventId(venue, concert)),
      concert,
      question,
      officialPosts: validPosts(body.officialPosts),
      notice,
      officialNotices,
      noticeBodies,
    });
    return Response.json(answer);
  } catch (e) {
    if (e instanceof LlmError) {
      return apiErrorResponse(e.code, "Couldn't answer right now.", { retryable: e.retryable, staffPhrase: HELP_PHRASE });
    }
    return apiErrorResponse("INTERNAL", "Something went wrong. Please try again.", { retryable: true, staffPhrase: HELP_PHRASE });
  }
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
    .slice(0, MAX_POSTS);
}
