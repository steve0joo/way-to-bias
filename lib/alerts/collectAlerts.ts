import type { AlertsResult, XPost } from "@/types/contracts";
import { stripAt, type XClient, type XUser } from "@/lib/x/client";
import { toPosts } from "@/lib/x/verify";
import { callClaudeJson } from "@/lib/llm/claude";
import { fetchAlerts, type FetchAlertsInput, type ImageLoader } from "./fetchAlerts";

export const MAX_POSTS_PER_CHECK = 20;

export type CollectDeps = {
  client: Pick<XClient, "lookupUsers" | "userTweets">;
  classify?: (input: FetchAlertsInput) => Promise<AlertsResult>;
  users: Map<string, XUser>;
  loadImage?: ImageLoader;
};

export function kstIso(d: Date): string {
  return `${new Date(d.getTime() + 9 * 3600_000).toISOString().slice(0, 19)}+09:00`;
}

export async function collectAlerts(
  { handle, since, now }: { handle: string; since: string; now: Date },
  { client, users, loadImage, classify = (input) => fetchAlerts(input, callClaudeJson, loadImage) }: CollectDeps,
): Promise<AlertsResult> {
  const checkedAt = kstIso(now);
  const key = stripAt(handle).toLowerCase();
  let user = users.get(key);
  if (!user) {
    user = (await client.lookupUsers([stripAt(handle)]))[0];
    if (!user) return { alerts: [], scannedPosts: 0, checkedAt };
    users.set(key, user);
  }

  const tweets = await client.userTweets(user.id, { startTime: new Date(since).toISOString(), maxResults: MAX_POSTS_PER_CHECK });
  const posts: XPost[] = toPosts(user, tweets);
  return classify({ posts, since, checkedAt });
}
