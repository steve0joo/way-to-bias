import { callClaudeJson, type CallClaudeJsonArgs } from "@/lib/llm/claude";
import type { NoticePage } from "@/lib/notice/client";
import type { OfficialNotice, ConcertContext, QaAnswer, Venue, XPost } from "@/types/contracts";
import { QA_SCHEMA, QA_SYSTEM } from "./prompt";
import { buildRefs } from "./refs";
import { ITEM_SEPARATOR, verifyCitations, type QaDraft } from "./verifyCitations";

type Caller = <T>(args: CallClaudeJsonArgs) => Promise<T>;

export const MAX_POSTS = 20;
export const MAX_OFFICIAL_NOTICES = 10;

export type AnswerInput = {
  concert?: ConcertContext;
  venue: Venue;
  question: string;
  officialPosts?: XPost[];
  notice?: NoticePage | "unavailable";
  officialNotices?: OfficialNotice[];
  noticeBodies?: Record<string, string>;
};

export async function answerQuestion(
  { venue, concert, question, officialPosts = [], notice, officialNotices = [], noticeBodies = {} }: AnswerInput,
  call: Caller = callClaudeJson,
): Promise<QaAnswer> {
  const posts = officialPosts.slice(0, MAX_POSTS);
  const page = notice === "unavailable" ? undefined : notice;
  const saved = officialNotices.slice(0, MAX_OFFICIAL_NOTICES);
  const items = [...buildRefs(venue, posts, page, saved, noticeBodies).values()].map((r) => ({ kind: r.kind, id: r.id, text: r.texts.join(ITEM_SEPARATOR) }));

  const draft = await call<QaDraft>({
    system: QA_SYSTEM,
    content: [
      {
        type: "text",
        text: `Venue: ${venue.name.en}\nConcert (JSON): ${JSON.stringify(concert ?? null)}\nItems (JSON):\n${JSON.stringify(items)}\n\nQuestion (JSON string):\n${JSON.stringify(question)}`,
      },
    ],
    schema: QA_SCHEMA as unknown as Record<string, unknown>,
    effort: "medium",
  });

  const answer = verifyCitations(draft, venue, posts, page, saved, noticeBodies);
  if (notice === undefined) return answer;
  return { ...answer, noticeStatus: page ? "read" : "unavailable" };
}
