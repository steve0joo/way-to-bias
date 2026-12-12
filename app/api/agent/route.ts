import { liveDeps, MAX_HISTORY, runAgent } from "@/lib/agent/runAgent";
import { apiErrorResponse } from "@/lib/http/apiError";
import { LlmError } from "@/lib/llm/claude";
import { serveMock } from "@/lib/mock/serveMock";
import { isAllowedNoticeUrl, UNSUPPORTED_TICKET_SITE } from "@/lib/notice/client";
import { validNotices } from "@/lib/notices/verify";
import { getVenue } from "@/lib/venues";
import { cleanProfile } from "@/lib/agent/profile";
import { matchingEventId, venueForEvent, readConcert } from "@/lib/venues/concert";
import mock from "@/mocks/agent.json";
import type { AgentMessage, AgentRequest, KoText, VenueId, XPost } from "@/types/contracts";

export const maxDuration = 150;

const MAX_TEXT_CHARS = 500;
const MAX_POSTS = 20;
const HELP_PHRASE: KoText = { ko: "도움이 필요해요. 안내 데스크가 어디예요?", en: "I need help. Where is the information desk?" };

export async function POST(req: Request) {
  return serveMock(req, { default: mock }) ?? chat(req);
}

async function chat(req: Request): Promise<Response> {
  const body = ((await req.json().catch(() => null)) ?? {}) as Partial<AgentRequest>;
  const venue = getVenue(body.venueId as VenueId);
  if (!venue) return apiErrorResponse("BAD_INPUT", "Unknown venue.");
  const messages = validMessages(body.messages);
  if (messages.at(-1)?.role !== "fan") return apiErrorResponse("BAD_INPUT", "Please type a message.");

  const concert = readConcert(venue.id, body);
  if (concert.noticeUrl && !isAllowedNoticeUrl(concert.noticeUrl)) return apiErrorResponse("BAD_INPUT", UNSUPPORTED_TICKET_SITE);

  try {
    const reply = await runAgent(
      {
        ...concert, venue: venueForEvent(venue, matchingEventId(venue, concert)), messages,
        fan: cleanProfile(body.fan, concert.dates),
        phase: body.phase === "navigate" || body.phase === "origin" || body.phase === "account" ? body.phase : "arrived",
        pendingQuestion: typeof body.pendingQuestion === "string" ? body.pendingQuestion.slice(0, MAX_TEXT_CHARS) : undefined,
        currentStep: typeof body.currentStep === "string" ? body.currentStep.slice(0, MAX_TEXT_CHARS) : undefined,
        officialPosts: validPosts(body.officialPosts), officialNotices: validNotices(body.officialNotices, concert.noticeUrl, concert.artist),
      },
      liveDeps(new Date().toISOString()),
    );
    return Response.json(reply);
  } catch (e) {
    if (e instanceof LlmError) return apiErrorResponse(e.code, "Couldn't answer right now.", { retryable: e.retryable, staffPhrase: HELP_PHRASE });
    return apiErrorResponse("INTERNAL", "Something went wrong. Please try again.", { retryable: true, staffPhrase: HELP_PHRASE });
  }
}

function validMessages(raw: unknown): AgentMessage[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((m): m is AgentMessage => (m?.role === "fan" || m?.role === "agent") && typeof m?.text === "string" && m.text.trim() !== "")
    .map((m) => ({ role: m.role, text: m.text.trim().slice(0, MAX_TEXT_CHARS) }))
    .slice(-MAX_HISTORY);
}

function validPosts(raw: unknown): XPost[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (p): p is XPost =>
        typeof p?.id === "string" && typeof p?.handle === "string" && typeof p?.text === "string" && typeof p?.createdAt === "string" && typeof p?.url === "string" && p.url.startsWith("https://x.com/"),
    )
    .slice(0, MAX_POSTS);
}
