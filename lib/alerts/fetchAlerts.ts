import { callClaudeJson, type CallClaudeJsonArgs } from "@/lib/llm/claude";
import type { AlertsResult, XPost } from "@/types/contracts";
import { ALERT_SCHEMA, ALERT_SYSTEM } from "./prompt";
import { isAfter, verifyAlerts, type AlertDraft } from "./verifyAlerts";

type Caller = <T>(args: CallClaudeJsonArgs) => Promise<T>;

export type FetchAlertsInput = { posts: XPost[]; since: string; checkedAt: string };

export async function fetchAlerts(
  { posts, since, checkedAt }: FetchAlertsInput,
  call: Caller = callClaudeJson,
): Promise<AlertsResult> {
  const fresh = posts.filter((p) => isAfter(p.createdAt, since));
  if (fresh.length === 0) return { alerts: [], scannedPosts: 0, checkedAt };

  const listed = fresh.map((p) => ({ id: p.id, createdAt: p.createdAt, text: p.text }));
  const out = await call<{ alerts: AlertDraft[] }>({
    system: ALERT_SYSTEM,
    content: [{ type: "text", text: `Posts (JSON):\n${JSON.stringify(listed)}` }],
    schema: ALERT_SCHEMA as unknown as Record<string, unknown>,
    effort: "low",
  });

  return { alerts: verifyAlerts(out.alerts ?? [], fresh, since), scannedPosts: fresh.length, checkedAt };
}
