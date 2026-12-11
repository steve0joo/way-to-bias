import { afterEach, describe, expect, it, vi } from "vitest";
import { createXClient, XApiError, fetchTweetImage } from "./client";

type Call = { url: string; init: RequestInit };

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

/** 요청 순서대로 응답을 돌려주는 가짜 fetch */
function fakeFetch(...responses: Response[]) {
  const calls: Call[] = [];
  const fn = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init: init ?? {} });
    const r = responses.shift();
    if (!r) throw new Error("unexpected fetch " + String(url));
    return r;
  });
  return { fetch: fn as unknown as typeof fetch, calls };
}

const token = (t = "tok1") => json(200, { token_type: "bearer", access_token: t });
const opts = { consumerKey: "ck", consumerSecret: "cs" };

afterEach(() => vi.useRealTimers());

describe("createXClient", () => {
  it("consumer key/secret으로 Basic 인증 토큰을 받고 Bearer로 부른다", async () => {
    const { fetch, calls } = fakeFetch(token(), json(200, { data: [{ id: "1", username: "a", name: "A" }] }));
    const x = createXClient({ ...opts, fetch });
    const users = await x.searchUsers("BOYNEXTDOOR");
    expect(users).toHaveLength(1);
    expect(calls[0].url).toBe("https://api.x.com/oauth2/token");
    expect(calls[0].init.method).toBe("POST");
    expect((calls[0].init.headers as Record<string, string>).Authorization).toBe(`Basic ${btoa("ck:cs")}`);
    expect(String(calls[0].init.body)).toBe("grant_type=client_credentials");
    expect(calls[1].url).toContain("/2/users/search?query=BOYNEXTDOOR");
    expect(calls[1].url).toContain("user.fields=verified_type%2Cpublic_metrics%2Cdescription%2Cprofile_image_url");
    expect((calls[1].init.headers as Record<string, string>).Authorization).toBe("Bearer tok1");
  });

  it("토큰을 캐시한다", async () => {
    const { fetch, calls } = fakeFetch(token(), json(200, { data: [] }), json(200, { data: [] }));
    const x = createXClient({ ...opts, fetch });
    await x.searchUsers("a");
    await x.searchUsers("b");
    expect(calls.filter((c) => c.url.includes("oauth2")).length).toBe(1);
  });

  it("401이면 토큰을 한 번 다시 받아 재시도한다", async () => {
    const { fetch, calls } = fakeFetch(token("old"), json(401, {}), token("new"), json(200, { data: [] }));
    const x = createXClient({ ...opts, fetch });
    await x.searchUsers("a");
    expect((calls[3].init.headers as Record<string, string>).Authorization).toBe("Bearer new");
  });

  it("재발급 뒤에도 401이면 UPSTREAM_ERROR", async () => {
    const { fetch } = fakeFetch(token(), json(401, {}), token(), json(401, {}));
    const err = await createXClient({ ...opts, fetch }).searchUsers("a").catch((e) => e);
    expect(err).toBeInstanceOf(XApiError);
    expect(err.code).toBe("UPSTREAM_ERROR");
    expect(err.retryable).toBe(false);
  });

  it("429는 RATE_LIMITED", async () => {
    const { fetch } = fakeFetch(token(), json(429, {}));
    const err = await createXClient({ ...opts, fetch }).searchUsers("a").catch((e) => e);
    expect(err.code).toBe("RATE_LIMITED");
    expect(err.retryable).toBe(true);
  });

  it("users/search가 403이면 핸들 조회로 대체한다", async () => {
    const { fetch, calls } = fakeFetch(
      token(),
      json(403, {}),
      json(200, { data: [{ id: "9", username: "BOYNEXTDOOR_KOZ", name: "BOYNEXTDOOR" }] }),
    );
    const x = createXClient({ ...opts, fetch });
    const users = await x.findUsers({ query: "BOYNEXTDOOR", handles: ["@BOYNEXTDOOR_KOZ"] });
    expect(users.map((u) => u.username)).toEqual(["BOYNEXTDOOR_KOZ"]);
    expect(calls[2].url).toContain("/2/users/by?usernames=BOYNEXTDOOR_KOZ");
  });

  it("검색 결과와 핸들 조회 결과를 합치고 중복을 뺀다", async () => {
    const { fetch } = fakeFetch(
      token(),
      json(200, { data: [{ id: "1", username: "a", name: "A" }] }),
      json(200, { data: [{ id: "1", username: "a", name: "A" }, { id: "2", username: "b", name: "B" }] }),
    );
    const users = await createXClient({ ...opts, fetch }).findUsers({ query: "q", handles: ["a", "b"] });
    expect(users.map((u) => u.id)).toEqual(["1", "2"]);
  });

  it("타임라인은 start_time과 tweet.fields를 붙인다", async () => {
    const { fetch, calls } = fakeFetch(token(), json(200, { data: [{ id: "5", text: "hi", author_id: "9" }] }));
    const tweets = await createXClient({ ...opts, fetch }).userTweets("9", {
      maxResults: 5,
      startTime: "2026-07-17T00:00:00Z",
    });
    expect(tweets).toHaveLength(1);
    expect(calls[1].url).toContain("/2/users/9/tweets?");
    expect(calls[1].url).toContain("start_time=2026-07-17T00%3A00%3A00Z");
    expect(calls[1].url).toContain("tweet.fields=created_at%2Cattachments%2Cauthor_id");
  });

  it("데이터가 없으면 빈 배열", async () => {
    const { fetch } = fakeFetch(token(), json(200, { meta: { result_count: 0 } }));
    expect(await createXClient({ ...opts, fetch }).userTweets("9")).toEqual([]);
  });

  it("10초를 넘기면 UPSTREAM_TIMEOUT", async () => {
    vi.useFakeTimers();
    const fetch = vi.fn(
      (_url: string, init?: RequestInit) =>
        new Promise<Response>((_, reject) => {
          init?.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")));
        }),
    ) as unknown as typeof globalThis.fetch;
    const p = createXClient({ ...opts, fetch }).searchUsers("a").catch((e) => e);
    await vi.advanceTimersByTimeAsync(10_000);
    const err = await p;
    expect(err.code).toBe("UPSTREAM_TIMEOUT");
  });

  it("키가 없으면 UPSTREAM_ERROR", async () => {
    const { fetch } = fakeFetch();
    const err = await createXClient({ consumerKey: "", consumerSecret: "", fetch }).searchUsers("a").catch((e) => e);
    expect(err.code).toBe("UPSTREAM_ERROR");
  });

  it("타임라인은 사진 주소를 함께 받아 글에 붙인다", async () => {
    const { fetch, calls } = fakeFetch(
      token(),
      json(200, {
        data: [
          { id: "5", text: "MD", author_id: "9", attachments: { media_keys: ["3_1", "7_2"] } },
          { id: "6", text: "hi", author_id: "9" },
        ],
        includes: {
          media: [
            { media_key: "3_1", type: "photo", url: "https://pbs.twimg.com/media/A.jpg" },
            { media_key: "7_2", type: "video" },
          ],
        },
      }),
    );
    const tweets = await createXClient({ ...opts, fetch }).userTweets("9");
    expect(calls[1].url).toContain("expansions=attachments.media_keys");
    expect(calls[1].url).toContain("media.fields=url%2Ctype");
    expect(tweets[0].image_urls).toEqual(["https://pbs.twimg.com/media/A.jpg"]);
    expect(tweets[1].image_urls).toBeUndefined();
  });
});

describe("fetchTweetImage", () => {
  const png = () => new Response(new Uint8Array([1, 2, 3]), { status: 200, headers: { "content-type": "image/png" } });

  it("X 사진 주소만 받아 base64로 돌려준다", async () => {
    const fetch = vi.fn(async () => png()) as unknown as typeof globalThis.fetch;
    const img = await fetchTweetImage("https://pbs.twimg.com/media/A.jpg", fetch);
    expect(img).toEqual({ base64: "AQID", mediaType: "image/png" });
  });

  it("다른 주소는 부르지 않는다", async () => {
    const fetch = vi.fn() as unknown as typeof globalThis.fetch;
    expect(await fetchTweetImage("https://evil.example/a.jpg", fetch)).toBeNull();
    expect(await fetchTweetImage("http://pbs.twimg.com/media/A.jpg", fetch)).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("실패, 이미지가 아닌 응답, 너무 큰 사진은 null", async () => {
    const fail = vi.fn(async () => new Response("", { status: 404 })) as unknown as typeof globalThis.fetch;
    expect(await fetchTweetImage("https://pbs.twimg.com/media/A.jpg", fail)).toBeNull();
    const html = vi.fn(async () => new Response("<html>", { headers: { "content-type": "text/html" } })) as unknown as typeof globalThis.fetch;
    expect(await fetchTweetImage("https://pbs.twimg.com/media/A.jpg", html)).toBeNull();
    const big = vi.fn(async () => new Response(new Uint8Array(5 * 1024 * 1024 + 1), { headers: { "content-type": "image/jpeg" } })) as unknown as typeof globalThis.fetch;
    expect(await fetchTweetImage("https://pbs.twimg.com/media/A.jpg", big)).toBeNull();
    const thrown = vi.fn(async () => { throw new Error("net"); }) as unknown as typeof globalThis.fetch;
    expect(await fetchTweetImage("https://pbs.twimg.com/media/A.jpg", thrown)).toBeNull();
  });
});
