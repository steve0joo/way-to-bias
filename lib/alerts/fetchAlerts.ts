import { callClaudeJson, type CallClaudeJsonArgs, type ClaudeContent } from "@/lib/llm/claude";
import type { TweetImage } from "@/lib/x/client";
import type { AlertsResult, XPost } from "@/types/contracts";
import { ALERT_SCHEMA, ALERT_SYSTEM } from "./prompt";
import { isAfter, verifyAlerts, type AlertDraft } from "./verifyAlerts";

type Caller = <T>(args: CallClaudeJsonArgs) => Promise<T>;

export type ImageLoader = (url: string) => Promise<TweetImage | null>;

export const MAX_IMAGES_PER_CHECK = 4;

export type FetchAlertsInput = { posts: XPost[]; since: string; checkedAt: string };

export async function fetchAlerts(
  { posts, since, checkedAt }: FetchAlertsInput,
  call: Caller = callClaudeJson,
  loadImage?: ImageLoader,
): Promise<AlertsResult> {
  const fresh = posts.filter((p) => isAfter(p.createdAt, since));
  if (fresh.length === 0) return { alerts: [], scannedPosts: 0, checkedAt };

  const listed = fresh.map((p) => ({ id: p.id, createdAt: p.createdAt, text: p.text }));
  const images = loadImage ? await postImages(fresh, loadImage) : [];
  const out = await call<{ alerts: AlertDraft[] }>({
    system: ALERT_SYSTEM,
    content: [{ type: "text", text: `Posts (JSON):\n${JSON.stringify(listed)}` }, ...images],
    schema: ALERT_SCHEMA as unknown as Record<string, unknown>,
    effort: "low",
  });

  return { alerts: verifyAlerts(out.alerts ?? [], fresh, since), scannedPosts: fresh.length, checkedAt };
}

async function postImages(posts: XPost[], loadImage: ImageLoader): Promise<ClaudeContent[]> {
  const wanted = posts.flatMap((p) => (p.imageUrls ?? []).map((url) => ({ postId: p.id, url }))).slice(0, MAX_IMAGES_PER_CHECK);
  const loaded = await Promise.all(wanted.map(async (w) => ({ ...w, image: await loadImage(w.url) })));
  return loaded.flatMap(({ postId, image }): ClaudeContent[] =>
    image ? [{ type: "text", text: `Image from post ${postId}:` }, { type: "image", ...image }] : [],
  );
}
