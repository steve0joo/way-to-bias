import { extractText, pickNoticeSection } from "./extract";

export const ALLOWED_NOTICE_HOSTS = ["nol.yanolja.com"];
const MAX_REDIRECTS = 3;

export type NoticePage = { url: string; text: string };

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

export async function fetchNotice(
  url: string,
  { fetch: f = fetch, timeoutMs = 10000, wholePage = false }: { fetch?: typeof fetch; timeoutMs?: number; wholePage?: boolean } = {},
): Promise<NoticePage> {
  if (!isAllowedNoticeUrl(url)) throw new NoticeError("BAD_INPUT", "This ticket site isn't supported yet.", false);

  const signal = AbortSignal.timeout(timeoutMs);
  let current = url;
  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const res = await f(current, { redirect: "manual", signal, headers: { accept: "text/html" } });
      if (res.status >= 300 && res.status < 400) {
        const next = new URL(res.headers.get("location") ?? "", current).toString();
        if (!isAllowedNoticeUrl(next)) throw new NoticeError("UPSTREAM_ERROR", "The ticket page moved to a site we don't read.", false);
        current = next;
        continue;
      }
      if (!res.ok) throw new NoticeError("UPSTREAM_ERROR", `The ticket page answered ${res.status}.`, res.status >= 500);
      if (!(res.headers.get("content-type") ?? "").includes("text/html")) {
        throw new NoticeError("UPSTREAM_ERROR", "The ticket page is not a web page.", false);
      }
      const text = extractText(await res.text());
      return { url, text: wholePage ? text : pickNoticeSection(text) };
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
