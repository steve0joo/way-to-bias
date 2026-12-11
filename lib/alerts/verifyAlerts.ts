import type { Alert, AlertCategory, StockItem, StockStatus, XPost } from "@/types/contracts";
import { ALERT_CATEGORIES } from "./prompt";

export type AlertDraft = {
  postId: string;
  category: AlertCategory | "none";
  titleEn: string;
  summaryEn: string;
  quote: string;
  stock?: StockItem[];
};

export const MAX_STOCK_ITEMS = 10;

const STOCK_WORDS: Record<StockStatus, readonly string[]> = {
  sold_out: ["품절", "매진", "소진", "완판", "sold out", "soldout"],
  low: ["품절 임박", "품절임박", "소량", "잔여", "얼마 남지", "few left", "low stock", "almost sold out"],
  restocked: ["재입고", "추가 입고", "추가입고", "restock"],
  available: ["구매 가능", "판매 중", "판매중", "재고 있", "in stock", "available"],
};

const NEARLY = ["품절 임박", "품절임박", "almost sold out"];

export function namesStatus(quote: string, status: StockStatus): boolean {
  let text = quote.toLowerCase();
  if (status === "sold_out") for (const w of NEARLY) text = text.split(w).join(" ");
  return (STOCK_WORDS[status] ?? []).some((w) => text.includes(w));
}

export function verifyStock(stock: StockItem[] | undefined, post: XPost): StockItem[] | undefined {
  const kept: StockItem[] = [];
  for (const s of stock ?? []) {
    const item = s.item?.trim() ?? "";
    const quote = s.quote?.trim() ?? "";
    if (!item || !quote || !(s.status in STOCK_WORDS)) continue;
    if (s.source === "text" && !post.text.includes(quote)) continue;
    if (s.source === "image" && !post.imageUrls?.length) continue;
    if (s.source !== "text" && s.source !== "image") continue;
    if (!namesStatus(quote, s.status)) continue;
    kept.push({ item, status: s.status, source: s.source, quote });
    if (kept.length === MAX_STOCK_ITEMS) break;
  }
  return kept.length > 0 ? kept : undefined;
}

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
    const stock = d.category === "goods" ? verifyStock(d.stock, post) : undefined;
    kept.set(post.id, {
      id: post.id,
      category: d.category as AlertCategory,
      titleEn,
      summaryEn: d.summaryEn?.trim() ?? "",
      quote,
      post,
      ...(stock ? { stock } : {}),
    });
  }

  return [...kept.values()].sort((a, b) => Date.parse(b.post.createdAt) - Date.parse(a.post.createdAt));
}
