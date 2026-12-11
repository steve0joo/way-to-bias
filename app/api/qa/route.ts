import { apiErrorResponse } from "@/lib/http/apiError";
import { LlmError } from "@/lib/llm/claude";
import { serveMock } from "@/lib/mock/serveMock";
import { fetchNotice, isAllowedNoticeUrl, type NoticePage } from "@/lib/notice/client";
import { parseNoticeUrl } from "@/lib/notices/verify";
import { answerQuestion, MAX_OFFICIAL_NOTICES, MAX_POSTS } from "@/lib/qa/answer";
import { getVenue } from "@/lib/venues";
import grounded from "@/mocks/qa.grounded.json";
import ungrounded from "@/mocks/qa.ungrounded.json";
import type { KoText, NoticeCategory, OfficialNotice, QaRequest, VenueId, XPost } from "@/types/contracts";

export const maxDuration = 30;

const MAX_QUESTION_CHARS = 500;
const HELP_PHRASE: KoText = { ko: "도움이 필요해요. 안내 데스크가 어디예요?", en: "I need help. Where is the information desk?" };

export async function POST(req: Request) {
  return serveMock(req, { default: grounded, ungrounded }) ?? answer(req);
}

async function answer(req: Request): Promise<Response> {
  const body = ((await req.json().catch(() => null)) ?? {}) as Partial<QaRequest>;
  const venue = getVenue(body.venueId as VenueId);
  const question = typeof body.question === "string" ? body.question.trim() : "";
  if (!venue) return apiErrorResponse("BAD_INPUT", "Unknown venue.");
  if (!question || question.length > MAX_QUESTION_CHARS) return apiErrorResponse("BAD_INPUT", "Please type a shorter question.");

  const noticeUrl = typeof body.noticeUrl === "string" ? body.noticeUrl.trim() : "";
  if (noticeUrl && !isAllowedNoticeUrl(noticeUrl)) return apiErrorResponse("BAD_INPUT", "This ticket site isn't supported yet.");

  try {
    const notice = noticeUrl ? await readNotice(noticeUrl) : undefined;
    const answer = await answerQuestion({
      venue,
      question,
      officialPosts: validPosts(body.officialPosts),
      notice,
      officialNotices: validNotices(body.officialNotices),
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

const CATEGORIES: NoticeCategory[] = ["entry", "ticket", "md", "schedule", "other"];

function validNotices(raw: unknown): OfficialNotice[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (n): n is OfficialNotice =>
        typeof n?.id === "string" &&
        typeof n?.url === "string" &&
        parseNoticeUrl(n.url) === n.id &&
        typeof n?.title === "string" &&
        CATEGORIES.includes(n?.category) &&
        typeof n?.foundAt === "string" &&
        Array.isArray(n?.quotes) &&
        n.quotes.length > 0 &&
        n.quotes.every((q: unknown) => typeof q === "string"),
    )
    .slice(0, MAX_OFFICIAL_NOTICES);
}
