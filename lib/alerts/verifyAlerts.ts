import type { Alert, AlertCategory, XPost } from "@/types/contracts";
import { ALERT_CATEGORIES } from "./prompt";

export type AlertDraft = {
  postId: string;
  category: AlertCategory | "none";
  titleEn: string;
  summaryEn: string;
  quote: string;
};

export function isAfter(createdAt: string, since: string): boolean {
  return Date.parse(createdAt) >= Date.parse(since);
}

export function verifyAlerts(drafts: AlertDraft[], posts: XPost[], since: string): Alert[] {
  const byId = new Map(posts.map((p) => [p.id, p]));
  const kept = new Map<string, Alert>();

  for (const d of drafts) {
    const post = byId.get(d.postId);
    if (!post || kept.has(post.id)) continue;
    if (!ALERT_CATEGORIES.includes(d.category as AlertCategory)) continue;
    if (!isAfter(post.createdAt, since)) continue;
    const quote = d.quote?.trim() ?? "";
    const titleEn = d.titleEn?.trim() ?? "";
    if (!quote || !titleEn || !post.text.includes(quote)) continue;
    kept.set(post.id, {
      id: post.id,
      category: d.category as AlertCategory,
      titleEn,
      summaryEn: d.summaryEn?.trim() ?? "",
      quote,
      post,
    });
  }

  return [...kept.values()].sort((a, b) => Date.parse(b.post.createdAt) - Date.parse(a.post.createdAt));
}
