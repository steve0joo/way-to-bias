import type { SearchResult } from "@/lib/llm/claude";
import type { NoticeCategory, OfficialNotice } from "@/types/contracts";

export const MAX_NOTICES = 10;
export const MAX_QUOTES = 5;

const PATTERNS: { host: string; path: RegExp; id: (m: RegExpMatchArray) => string }[] = [
  { host: "weverse.io", path: /^\/([A-Za-z0-9_-]+)\/notice\/(\d+)\/?$/, id: (m) => `weverse:${m[1]}:${m[2]}` },
  { host: "shop.weverse.io", path: /^\/(?:[^/]+\/)*notices\/(\d+)\/?$/, id: (m) => `weverse-shop:${m[1]}` },
  { host: "nol.yanolja.com", path: /^\/ticket\/products\/(\d+)\/?$/, id: (m) => `nol:${m[1]}` },
];

const VENUE_PAGES: Record<string, string> = {
  "ksponco.or.kr/olympicpark/menu.es?a20106010000": "venue:kspo-dome:park-facilities",
  "ksponco.or.kr/olympicpark/menu.es?a20106020000": "venue:kspo-dome:park-stores",
  "ksponco.or.kr/olympicpark/map?a20102000000": "venue:kspo-dome:park-map",
  "ksponco.or.kr/menu.es?a10405060100": "venue:kspo-dome:facility-guide",
  "sisul.or.kr/open_content/skydome/introduce/facility.jsp": "venue:gocheok-sky-dome:facility-guide",
  "sisul.or.kr/open_content/skydome/introduce/location.jsp": "venue:gocheok-sky-dome:directions",
};

export function parseNoticeUrl(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  const host = url.hostname.replace(/^www\./, "");
  const pathAndQuery = host === "ksponco.or.kr"
    ? `${host}${url.pathname}?${url.searchParams.get("mid") ?? ""}`
    : `${host}${url.pathname}`;
  const venueId = VENUE_PAGES[pathAndQuery];
  if (venueId) return venueId;
  for (const p of PATTERNS) {
    if (url.hostname !== p.host) continue;
    const m = url.pathname.match(p.path);
    if (m) return p.id(m);
  }
  return null;
}

const KEYWORDS: [NoticeCategory, string[]][] = [
  ["md", ["merch", " md", "md ", "굿즈", "album pickup", "pickup guide", "상품"]],
  ["entry", ["entry", "entrance", "admission", "입장", "본인확인", "본인 확인", "gate", "게이트"]],
  ["ticket", ["ticket", "티켓", "예매", "pre-sale", "presale", "booking"]],
  ["schedule", ["schedule", "일정 변경", "postpone", "연기", "cancel", "취소"]],
  ["facility", ["locker", "restroom", "facility", "amenities", "물품보관함", "화장실", "시설 안내", "편의시설"]],
];

function categoryIn(text: string): NoticeCategory | null {
  const t = ` ${text.toLowerCase()} `;
  for (const [category, words] of KEYWORDS) if (words.some((w) => t.includes(w))) return category;
  return null;
}

export function categoryOf(title: string, quotes: string[]): NoticeCategory {
  return categoryIn(title) ?? categoryIn(quotes.join(" ")) ?? "other";
}

export function verifyNotices(result: SearchResult, foundAt: string): OfficialNotice[] {
  const titles = new Map(result.results.map((r) => [r.url, r.title]));
  const byId = new Map<string, { url: string; citationTitle: string | null; quotes: string[] }>();

  for (const c of result.citations) {
    const quote = c.citedText.trim();
    const id = parseNoticeUrl(c.url);
    if (!quote || !id) continue;
    const entry = byId.get(id) ?? { url: c.url, citationTitle: c.title, quotes: [] };
    if (!entry.quotes.includes(quote) && entry.quotes.length < MAX_QUOTES) entry.quotes.push(quote);
    byId.set(id, entry);
  }

  return [...byId.entries()].slice(0, MAX_NOTICES).map(([id, e]) => {
    const title = titles.get(e.url)?.trim() || e.citationTitle?.trim() || e.url;
    return { id, url: e.url, title, category: id.startsWith("venue:") ? "facility" : categoryOf(title, e.quotes), quotes: e.quotes, foundAt };
  });
}

const CATEGORIES: NoticeCategory[] = ["entry", "ticket", "md", "schedule", "facility", "other"];

export function noticesForTicket(notices: OfficialNotice[], noticeUrl?: string, artist?: string): OfficialNotice[] {
  const product = noticeUrl && parseNoticeUrl(noticeUrl);
  const normalizedArtist = artist?.normalize("NFKC").toLowerCase().replace(/[^a-z0-9]/g, "");
  return notices.filter((n) => {
    if (product && n.id.startsWith("nol:")) return n.id === product;
    if (normalizedArtist && (n.id.startsWith("weverse:") || n.id.startsWith("weverse-shop:"))) {
      const channel = n.id.startsWith("weverse:") ? n.id.split(":")[1].toLowerCase().replace(/[^a-z0-9]/g, "") : "";
      const context = [n.title, ...n.quotes].join(" ").toLowerCase().replace(/[^a-z0-9]/g, "");
      if (normalizedArtist.length >= 2 && normalizedArtist !== channel && !context.includes(normalizedArtist)) return false;
    }
    return true;
  });
}

export function validNotices(raw: unknown, noticeUrl?: string, artist?: string): OfficialNotice[] {
  if (!Array.isArray(raw)) return [];
  const notices = raw
    .filter(
      (n): n is OfficialNotice =>
        typeof n?.id === "string" &&
        typeof n?.url === "string" &&
        parseNoticeUrl(n.url) === n.id &&
        typeof n?.title === "string" &&
        CATEGORIES.includes(n?.category) &&
        typeof n?.foundAt === "string" &&
        Array.isArray(n?.quotes) &&
        n.quotes.length > 0 &&
        n.quotes.every((q: unknown) => typeof q === "string"),
    )
    .slice(0, MAX_NOTICES);
  return noticesForTicket(notices, noticeUrl, artist);
}
