import { callClaudeJson, type CallClaudeJsonArgs } from "@/lib/llm/claude";
import type { NoticePage } from "@/lib/notice/client";
import { buildRefs } from "@/lib/qa/refs";
import { checkCitations, ITEM_SEPARATOR, type DraftCitation } from "@/lib/qa/verifyCitations";
import type { ArrivalGuide, ConcertContext, FanProfile, GuideFollowUp, GuideStep, KoText, OfficialNotice, Venue, XPost } from "@/types/contracts";
import { GUIDE_SCHEMA, GUIDE_SYSTEM } from "./prompt";

type Caller = <T>(args: CallClaudeJsonArgs) => Promise<T>;

export const MAX_STEPS = 5;
const MAX_NOTICES = 10;
const MAX_POSTS = 20;
const FALLBACK_PHRASE: KoText = { ko: "제 대기줄은 어디예요?", en: "Where is my line?" };

type GuideDraft = {
  lineLocationQuote: string;
  ticketPickupQuote: string;
  steps: { titleEn: string; detailEn: string; citations: DraftCitation[] }[];
  staffPhrase: KoText;
};

export type GuideInput = {
  venue: Venue;
  concert?: ConcertContext;
  profile: FanProfile;
  officialPosts?: XPost[];
  officialNotices?: OfficialNotice[];
  noticeBodies?: Record<string, string>;
  notice?: NoticePage | "unavailable";
};

export function followUpFor(p: FanProfile): GuideFollowUp | null {
  if (p.seat === "unknown") return "seat";
  if (p.goodsPreordered === false && p.wantsGoods === undefined) return "wants_goods";
  return null;
}

export async function buildGuide({ venue, concert, profile, officialPosts = [], officialNotices = [], noticeBodies = {}, notice }: GuideInput, call: Caller = callClaudeJson): Promise<ArrivalGuide> {
  const followUp = followUpFor(profile);
  if (followUp) return { followUp, steps: [], lineFound: true };

  const page = notice === "unavailable" ? undefined : notice;
  const refs = buildRefs(venue, officialPosts.slice(0, MAX_POSTS), page, officialNotices.slice(0, MAX_NOTICES), noticeBodies);
  const items = [...refs.values()].map((r) => ({ kind: r.kind, id: r.id, text: r.texts.join(ITEM_SEPARATOR) }));
  const fan = { seat: profile.seat, goodsPreordered: profile.goodsPreordered, wantsGoods: profile.wantsGoods ?? null };

  const draft = await call<GuideDraft>({
    system: GUIDE_SYSTEM,
    content: [{ type: "text", text: `Venue: ${venue.name.en}\nConcert (JSON): ${JSON.stringify(concert ?? null)}\nFan profile (JSON):\n${JSON.stringify(fan)}\nItems (JSON):\n${JSON.stringify(items)}` }],
    schema: GUIDE_SCHEMA as unknown as Record<string, unknown>,
    effort: "medium",
  });

  const steps: GuideStep[] = [];
  for (const s of draft.steps ?? []) {
    const titleEn = s.titleEn?.trim();
    const citations = checkCitations(s.citations ?? [], refs);
    if (titleEn && citations.length > 0) steps.push({ titleEn, detailEn: s.detailEn?.trim() ?? "", citations });
    if (steps.length === MAX_STEPS) break;
  }

  // A general facility or another surviving step cannot stand in for a rejected location quote.
  const showQuotes = new Set(steps.flatMap((step) => step.citations)
    .filter((c) => c.kind !== "venue" || venue.facilities.some((f) => f.id === c.refId && f.eventSpecific))
    .map((c) => c.quote));
  const lineFound = showQuotes.has(draft.lineLocationQuote?.trim());
  const guide: ArrivalGuide = { followUp: null, steps, lineFound };
  if (!showQuotes.has(draft.ticketPickupQuote?.trim())) {
    guide.ticketPickupPhrase = {
      ko: "이 공연 티켓은 현장에서 수령할 수 있나요? 어디로 가면 될까요?",
      en: "Can I pick up my ticket here? Where should I go?",
    };
  }
  if (!lineFound) guide.staffPhrase = phrase(draft.staffPhrase);
  if (notice !== undefined) guide.noticeStatus = page ? "read" : "unavailable";
  return guide;
}

function phrase(p: KoText | undefined): KoText {
  const ko = p?.ko?.trim();
  const en = p?.en?.trim();
  return ko && en ? { ko, en } : FALLBACK_PHRASE;
}
