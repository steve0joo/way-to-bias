import type { Venue, XAccountSearchResult } from "@/types/contracts";
import { stripAt, XApiError, type XClient, type XTweet, type XUser } from "./client";
import { buildSignals } from "./signals";
import { toCandidate, toPosts } from "./verify";

export type AccountsClient = Pick<XClient, "findUsers" | "lookupUsers" | "userTweets">;

export const MAX_CANDIDATES = 5;

export type AccountsSearch = { query?: string; handle?: string; venue: Venue };

export async function searchAccounts({ query, handle, venue }: AccountsSearch, client: AccountsClient): Promise<XAccountSearchResult> {
  const typed = handle?.trim() || (query?.trim().startsWith("@") ? query.trim() : "");
  const venueHandles = venue.events.map((e) => e.officialXHandle).filter((h): h is string => Boolean(h));

  const users = typed
    ? await client.lookupUsers([stripAt(typed)])
    : await client.findUsers({ query: query?.trim() ?? "", handles: venueHandles });

  const picked = users.slice(0, MAX_CANDIDATES);
  const timelines = await Promise.all(picked.map((u) => recentTweets(client, u)));

  const candidates = picked.map((u, i) => {
    const posts = toPosts(u, timelines[i]);
    const base = toCandidate(u, timelines[i], []);
    const signalsEn = buildSignals({
      handle: u.username,
      posterHandles: [],
      venueHandles,
      recentPostCount: posts.length,
      verifiedType: base.verifiedType,
      followers: base.followers,
    });
    return { ...base, signalsEn };
  });

  return { query: typed || query?.trim() || "", candidates };
}

async function recentTweets(client: AccountsClient, user: XUser): Promise<XTweet[]> {
  try {
    return await client.userTweets(user.id, { maxResults: 5 });
  } catch (e) {
    if (e instanceof XApiError && e.code === "RATE_LIMITED") throw e;
    return [];
  }
}
