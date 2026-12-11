import type { XAccountCandidate, XPost, XVerifiedType } from "@/types/contracts";
import type { XTweet, XUser } from "./client";

const VERIFIED: XVerifiedType[] = ["business", "government", "blue", "none"];
const MAX_RECENT = 3;

/** X API 응답에 있는 그 계정의 글만 XPost로 바꾼다. id·원문·시각이 없거나 다른 작성자의 글은 버린다. */
export function toPosts(user: XUser, tweets: XTweet[]): XPost[] {
  const posts: XPost[] = [];
  for (const t of tweets) {
    if (!t.id || !/^\d+$/.test(t.id)) continue;
    if (typeof t.text !== "string" || !t.text) continue;
    if (!t.created_at) continue;
    if (t.author_id !== undefined && t.author_id !== user.id) continue;
    posts.push({
      id: t.id,
      handle: user.username,
      text: decodeEntities(t.text),
      createdAt: t.created_at,
      url: `https://x.com/${user.username}/status/${t.id}`,
      hasMedia: (t.attachments?.media_keys?.length ?? 0) > 0,
      ...(t.image_urls?.length ? { imageUrls: t.image_urls } : {}),
    });
  }
  return posts;
}

export function toCandidate(user: XUser, tweets: XTweet[], signalsEn: string[]): XAccountCandidate {
  const vt = user.verified_type as XVerifiedType | undefined;
  const followers = user.public_metrics?.followers_count;
  return {
    userId: user.id,
    handle: user.username,
    displayName: user.name,
    verifiedType: vt && VERIFIED.includes(vt) ? vt : "unknown",
    followers: typeof followers === "number" ? followers : null,
    bio: user.description ?? "",
    avatarUrl: user.profile_image_url ?? null,
    profileUrl: `https://x.com/${user.username}`,
    signalsEn,
    recentPosts: toPosts(user, tweets).slice(0, MAX_RECENT),
  };
}

const ENTITIES: Record<string, string> = { "&lt;": "<", "&gt;": ">", "&amp;": "&" };

export function decodeEntities(text: string): string {
  return text.replace(/&(lt|gt|amp);/g, (m) => ENTITIES[m]);
}
