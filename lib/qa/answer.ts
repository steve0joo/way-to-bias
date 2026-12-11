import { callClaudeJson, type CallClaudeJsonArgs } from "@/lib/llm/claude";
import type { QaAnswer, Venue, XPost } from "@/types/contracts";
import { QA_SCHEMA, QA_SYSTEM } from "./prompt";
import { buildRefs } from "./refs";
import { verifyCitations, type QaDraft } from "./verifyCitations";

type Caller = <T>(args: CallClaudeJsonArgs) => Promise<T>;

export const MAX_POSTS = 20;

export type AnswerInput = { venue: Venue; question: string; officialPosts?: XPost[] };

export async function answerQuestion(
  { venue, question, officialPosts = [] }: AnswerInput,
  call: Caller = callClaudeJson,
): Promise<QaAnswer> {
  const posts = officialPosts.slice(0, MAX_POSTS);
  const items = [...buildRefs(venue, posts).values()].map((r) => ({ kind: r.kind, id: r.id, text: r.texts.join(" / ") }));

  const draft = await call<QaDraft>({
    system: QA_SYSTEM,
    content: [
      {
        type: "text",
        text: `Venue: ${venue.name.en}\nItems (JSON):\n${JSON.stringify(items)}\n\nQuestion (JSON string):\n${JSON.stringify(question)}`,
      },
    ],
    schema: QA_SCHEMA as unknown as Record<string, unknown>,
    effort: "low",
  });

  return verifyCitations(draft, venue, posts);
}
