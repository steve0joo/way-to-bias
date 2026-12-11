/** X API v2 호출 (ADR-012). 앱 전용 Bearer 토큰으로 읽기만 한다. 외부 호출은 이 파일에서만 한다. */

const BASE = "https://api.x.com";
const USER_FIELDS = "verified_type,public_metrics,description,profile_image_url";
const TWEET_FIELDS = "created_at,attachments,author_id";

export type XUser = {
  id: string;
  username: string;
  name: string;
  description?: string;
  verified_type?: string;
  public_metrics?: { followers_count?: number };
  profile_image_url?: string;
};

export type XTweet = {
  id?: string;
  text?: string;
  author_id?: string;
  created_at?: string;
  attachments?: { media_keys?: string[] };
  image_urls?: string[];
};

type XMedia = { media_key?: string; type?: string; url?: string };

export type TweetImage = { base64: string; mediaType: "image/jpeg" | "image/png" | "image/webp" };

const IMAGE_HOST = "pbs.twimg.com";
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES: readonly TweetImage["mediaType"][] = ["image/jpeg", "image/png", "image/webp"];

/** route 핸들러가 ApiError로 바꾼다. code는 types/contracts.ts의 ApiError code와 같다. */
export class XApiError extends Error {
  constructor(
    public code: "UPSTREAM_TIMEOUT" | "UPSTREAM_ERROR" | "RATE_LIMITED",
    message: string,
    public retryable: boolean,
    public status?: number,
  ) {
    super(message);
    this.name = "XApiError";
  }
}

export type XClientOptions = {
  consumerKey: string;
  consumerSecret: string;
  fetch: typeof fetch;
  timeoutMs?: number; // 기본 10000
};

export type XClient = ReturnType<typeof createXClient>;

export function createXClient(opts: XClientOptions) {
  const timeoutMs = opts.timeoutMs ?? 10_000;
  let token: string | null = null;

  async function request(url: string, init: RequestInit): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await opts.fetch(url, { ...init, signal: controller.signal });
    } catch (err) {
      if (controller.signal.aborted) throw new XApiError("UPSTREAM_TIMEOUT", "X API request timed out", true);
      throw new XApiError("UPSTREAM_ERROR", `X API request failed: ${(err as Error)?.message ?? err}`, true);
    } finally {
      clearTimeout(timer);
    }
  }

  async function getToken(): Promise<string> {
    if (token) return token;
    if (!opts.consumerKey || !opts.consumerSecret) {
      throw new XApiError("UPSTREAM_ERROR", "X API credentials are not configured", false);
    }
    const res = await request(`${BASE}/oauth2/token`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${btoa(`${opts.consumerKey}:${opts.consumerSecret}`)}`,
        "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
      },
      body: "grant_type=client_credentials",
    });
    if (!res.ok) throw statusError(res.status, "token");
    const body = (await res.json()) as { access_token?: string };
    if (!body.access_token) throw new XApiError("UPSTREAM_ERROR", "X API returned no token", false);
    token = body.access_token;
    return token;
  }

  /** GET 한 번. 401이면 토큰을 한 번 다시 받아 재시도한다. */
  async function get<T>(path: string, params: Record<string, string | undefined>): Promise<T> {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v !== undefined) qs.set(k, v);
    const url = `${BASE}${path}?${qs.toString()}`;
    for (let attempt = 0; attempt < 2; attempt++) {
      const res = await request(url, { method: "GET", headers: { Authorization: `Bearer ${await getToken()}` } });
      if (res.status === 401 && attempt === 0) {
        token = null;
        continue;
      }
      if (!res.ok) throw statusError(res.status, path);
      return (await res.json()) as T;
    }
    throw new XApiError("UPSTREAM_ERROR", "X API authentication failed", false, 401);
  }

  async function searchUsers(query: string, maxResults = 5): Promise<XUser[]> {
    const body = await get<{ data?: XUser[] }>("/2/users/search", {
      query,
      max_results: String(maxResults),
      "user.fields": USER_FIELDS,
    });
    return body.data ?? [];
  }

  async function lookupUsers(handles: string[]): Promise<XUser[]> {
    const usernames = [...new Set(handles.map(stripAt).filter(Boolean))];
    if (usernames.length === 0) return [];
    const body = await get<{ data?: XUser[] }>("/2/users/by", {
      usernames: usernames.join(","),
      "user.fields": USER_FIELDS,
    });
    return body.data ?? [];
  }

  /**
   * 검색어로 찾고, 알고 있는 핸들(포스터·공연장 데이터·직접 입력)도 조회해 합친다.
   * users/search 권한이 없으면(403) 핸들 조회만 한다.
   */
  async function findUsers(args: { query: string; handles: string[] }): Promise<XUser[]> {
    let found: XUser[] = [];
    if (args.query.trim()) {
      try {
        found = await searchUsers(args.query.trim());
      } catch (err) {
        if (!(err instanceof XApiError && err.status === 403)) throw err;
      }
    }
    const known = await lookupUsers(args.handles);
    const byId = new Map<string, XUser>();
    for (const u of [...found, ...known]) if (!byId.has(u.id)) byId.set(u.id, u);
    return [...byId.values()];
  }

  async function userTweets(userId: string, o: { maxResults?: number; startTime?: string } = {}): Promise<XTweet[]> {
    const body = await get<{ data?: XTweet[]; includes?: { media?: XMedia[] } }>(`/2/users/${encodeURIComponent(userId)}/tweets`, {
      max_results: String(Math.min(Math.max(o.maxResults ?? 5, 5), 100)),
      start_time: o.startTime,
      "tweet.fields": TWEET_FIELDS,
      expansions: "attachments.media_keys",
      "media.fields": "url,type",
    });
    const photos = new Map<string, string>();
    for (const m of body.includes?.media ?? []) if (m.type === "photo" && m.media_key && m.url) photos.set(m.media_key, m.url);
    return (body.data ?? []).map((t) => {
      const urls = (t.attachments?.media_keys ?? []).flatMap((k) => photos.get(k) ?? []);
      return urls.length > 0 ? { ...t, image_urls: urls } : t;
    });
  }

  return { searchUsers, lookupUsers, findUsers, userTweets };
}

export async function fetchTweetImage(url: string, fetchFn: typeof fetch, timeoutMs = 10_000): Promise<TweetImage | null> {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:" || parsed.hostname !== IMAGE_HOST) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchFn(parsed.toString(), { signal: controller.signal });
    if (!res.ok) return null;
    const mediaType = (res.headers.get("content-type") ?? "").split(";")[0].trim() as TweetImage["mediaType"];
    if (!IMAGE_TYPES.includes(mediaType)) return null;
    const bytes = new Uint8Array(await res.arrayBuffer());
    if (bytes.byteLength > MAX_IMAGE_BYTES) return null;
    return { base64: Buffer.from(bytes).toString("base64"), mediaType };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function stripAt(handle: string): string {
  return handle.trim().replace(/^@/, "");
}

function statusError(status: number, what: string): XApiError {
  if (status === 429) return new XApiError("RATE_LIMITED", "X API rate limit reached", true, status);
  if (status >= 500) return new XApiError("UPSTREAM_ERROR", `X API error ${status} (${what})`, true, status);
  return new XApiError("UPSTREAM_ERROR", `X API error ${status} (${what})`, false, status);
}
