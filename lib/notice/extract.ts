export const MAX_NOTICE_CHARS = 20000;

const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", "#39": "'" };

function decode(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+|#39);/gi, (m, e: string) => {
    const k = e.toLowerCase();
    if (k in NAMED) return NAMED[k];
    if (k.startsWith("#x")) return String.fromCodePoint(parseInt(k.slice(2), 16));
    if (k.startsWith("#")) return String.fromCodePoint(parseInt(k.slice(1), 10));
    return m;
  });
}

export function extractText(html: string): string {
  const stripped = html
    .replace(/<(script|style|noscript|template)\b[\s\S]*?<\/\1\s*>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]+>/g, " ");
  return decode(stripped).replace(/\s+/g, " ").trim().slice(0, MAX_NOTICE_CHARS);
}

const META_TAG = /<meta\b[^>]*>/gi;
const OG_IMAGE_PROPERTY = /\bproperty\s*=\s*["']og:image["']/i;
const CONTENT_ATTR = /\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)')/i;

export function extractPosterImageUrl(html: string, pageUrl: string): string | null {
  for (const [tag] of html.matchAll(META_TAG)) {
    if (!OG_IMAGE_PROPERTY.test(tag)) continue;
    const content = tag.match(CONTENT_ATTR);
    const raw = decode(content?.[1] ?? content?.[2] ?? "").trim();
    if (!raw) return null;
    try {
      const url = new URL(raw, pageUrl);
      return url.protocol === "https:" ? url.toString() : null;
    } catch {
      return null;
    }
  }
  return null;
}

export const NOTICE_HEADINGS = ["필수 확인 사항"];

export function pickNoticeSection(text: string): string {
  const starts = NOTICE_HEADINGS.map((h) => text.indexOf(h)).filter((i) => i >= 0);
  return starts.length ? text.slice(Math.min(...starts)) : text;
}
