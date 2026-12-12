import { parseNoticeUrl } from "@/lib/notices/verify";
import { extractPosterImageUrl, extractText, pickNoticeSection } from "./extract";

export const ALLOWED_NOTICE_HOSTS = [
  "nol.yanolja.com",
  "tickets.interpark.com",
  "ticket.interpark.com",
  "ticket.melon.com",
];
export const UNSUPPORTED_TICKET_SITE =
  "That link isn't a ticket page I can read. Paste the ticket page from NOL, Interpark or Melon Ticket, or upload the poster.";
const MAX_REDIRECTS = 3;

export type NoticePage = { url: string; text: string; posterImageUrl?: string };

export class NoticeError extends Error {
  constructor(
    public code: "BAD_INPUT" | "UPSTREAM_TIMEOUT" | "UPSTREAM_ERROR",
    message: string,
    public retryable: boolean,
  ) {
    super(message);
    this.name = "NoticeError";
  }
}

export function isAllowedNoticeUrl(raw: string): boolean {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return false;
  }
  return u.protocol === "https:" && !u.username && !u.password && !u.port && ALLOWED_NOTICE_HOSTS.includes(u.hostname);
}

export const BOT_USER_AGENT = "Mozilla/5.0 (compatible; ChoiaeBot/1.0)";

type FetchOptions = { fetch?: typeof fetch; timeoutMs?: number };

export async function fetchNotice(url: string, { wholePage = false, ...opts }: FetchOptions & { wholePage?: boolean } = {}): Promise<NoticePage> {
  if (!isAllowedNoticeUrl(url)) throw new NoticeError("BAD_INPUT", UNSUPPORTED_TICKET_SITE, false);
  const html = await fetchPageHtml(url, isAllowedNoticeUrl, { accept: "text/html" }, opts);
  const text = extractText(html);
  const posterImageUrl = extractPosterImageUrl(html, url);
  return { url, text: wholePage ? text : pickNoticeSection(text), ...(posterImageUrl && { posterImageUrl }) };
}

export async function fetchOfficialNotice(url: string, opts: FetchOptions = {}): Promise<NoticePage> {
  const isOfficial = (u: string) => parseNoticeUrl(u) !== null;
  if (!isOfficial(url)) throw new NoticeError("BAD_INPUT", "Not an official notice page.", false);
  const html = await fetchPageHtml(url, isOfficial, { accept: "text/html", "user-agent": BOT_USER_AGENT }, opts);
  return { url, text: extractText(html) };
}

async function fetchPageHtml(
  url: string,
  allowed: (u: string) => boolean,
  headers: Record<string, string>,
  { fetch: f = fetch, timeoutMs = 10000 }: FetchOptions,
): Promise<string> {
  const signal = AbortSignal.timeout(timeoutMs);
  let current = url;
  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const res = await f(current, { redirect: "manual", signal, headers });
      if (res.status >= 300 && res.status < 400) {
        const next = new URL(res.headers.get("location") ?? "", current).toString();
        if (!allowed(next)) throw new NoticeError("UPSTREAM_ERROR", "The ticket page moved to a site we don't read.", false);
        current = next;
        continue;
      }
      if (!res.ok) throw new NoticeError("UPSTREAM_ERROR", `The ticket page answered ${res.status}.`, res.status >= 500);
      if (!(res.headers.get("content-type") ?? "").includes("text/html")) {
        throw new NoticeError("UPSTREAM_ERROR", "The ticket page is not a web page.", false);
      }
      return await res.text();
    }
    throw new NoticeError("UPSTREAM_ERROR", "The ticket page redirected too many times.", false);
  } catch (e) {
    if (e instanceof NoticeError) throw e;
    if (e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError")) {
      throw new NoticeError("UPSTREAM_TIMEOUT", "The ticket page took too long.", true);
    }
    throw new NoticeError("UPSTREAM_ERROR", "Couldn't reach the ticket page.", true);
  }
}
