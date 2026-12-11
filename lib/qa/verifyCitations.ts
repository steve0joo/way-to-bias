import type { NoticePage } from "@/lib/notice/client";
import type { Citation, KoText, OfficialNotice, QaAnswer, Venue, XPost } from "@/types/contracts";
import { buildRefs, findRef } from "./refs";

export type QaDraft = {
  grounded: boolean;
  answerEn: string;
  citations: { kind: Citation["kind"]; refId: string; quote: string }[];
  staffPhrase: KoText;
};

export const UNGROUNDED_ANSWER_EN = "I don't have that in the venue info. Show this to staff.";
export const FALLBACK_STAFF_PHRASE: KoText = { ko: "이것 좀 도와주실 수 있나요?", en: "Could you help me with this?" };

export function verifyCitations(
  draft: QaDraft,
  venue: Venue,
  posts: XPost[],
  notice?: NoticePage,
  officialNotices: OfficialNotice[] = [],
): QaAnswer {
  const refs = buildRefs(venue, posts, notice, officialNotices);
  const seen = new Set<string>();
  const citations: Citation[] = [];

  for (const c of draft.grounded ? draft.citations ?? [] : []) {
    const quote = c.quote?.trim() ?? "";
    const ref = findRef(refs, c.kind, c.refId);
    if (!quote || !ref || !ref.texts.some((t) => t.includes(quote))) continue;
    const key = `${c.kind}:${c.refId}:${quote}`;
    if (seen.has(key)) continue;
    seen.add(key);
    citations.push(ref.url ? { kind: c.kind, refId: c.refId, quote, url: ref.url } : { kind: c.kind, refId: c.refId, quote });
  }

  const answerEn = draft.answerEn?.trim() ?? "";
  if (citations.length > 0 && answerEn) return { grounded: true, answerEn, citations };

  return { grounded: false, answerEn: UNGROUNDED_ANSWER_EN, citations: [], staffPhrase: staffPhraseOf(draft.staffPhrase) };
}

function staffPhraseOf(p: KoText | undefined): KoText {
  const ko = p?.ko?.trim();
  const en = p?.en?.trim();
  return ko && en ? { ko, en } : FALLBACK_STAFF_PHRASE;
}
