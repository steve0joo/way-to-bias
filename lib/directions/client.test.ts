import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchTransit, fetchWalk, KakaoError } from "./client";
import { parseTransit, parseWalk } from "./parseKakao";

const KEY = "test-rest-key";
const GWANGHWAMUN = { lat: 37.5726, lng: 126.9769 };
const KSPO = { lat: 37.5194, lng: 127.1272 };

function fixture(name: string): unknown {
  return JSON.parse(readFileSync(join(process.cwd(), "tests/fixtures/kakao", name), "utf8"));
}

function respond(body: unknown, status = 200) {
  return vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body), { status }));
}

/** 응답하지 않다가 signal이 끊기면 거절하는 fetch */
function hang() {
  return vi.fn<typeof fetch>(
    (_input, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")));
      }),
  );
}

afterEach(() => {
  vi.useRealTimers();
});

describe("fetchTransit", () => {
  it("대중교통 경로를 경도·위도 순서의 인자와 REST 키 헤더로 부른다", async () => {
    const fetchMock = respond(fixture("transit.gwanghwamun-kspo.json"));
    await fetchTransit(GWANGHWAMUN, KSPO, { restKey: KEY, fetch: fetchMock });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [input, init] = fetchMock.mock.calls[0];
    const url = new URL(String(input));
    expect(url.origin + url.pathname).toBe("https://dapi.kakao.com/v2/routing/publictraffic");
    expect(url.searchParams.get("start_x")).toBe("126.9769");
    expect(url.searchParams.get("start_y")).toBe("37.5726");
    expect(url.searchParams.get("end_x")).toBe("127.1272");
    expect(url.searchParams.get("end_y")).toBe("37.5194");
    expect(new Headers(init?.headers).get("Authorization")).toBe(`KakaoAK ${KEY}`);
    expect(String(input)).not.toContain(KEY);
  });

  it("응답 JSON을 그대로 돌려주고 parseTransit이 읽을 수 있다", async () => {
    const raw = await fetchTransit(GWANGHWAMUN, KSPO, {
      restKey: KEY,
      fetch: respond(fixture("transit.gwanghwamun-kspo.json")),
    });
    expect(parseTransit(raw)?.segments[0]).toMatchObject({ kind: "ride", lineName: "5호선" });
  });

  it("lang: en이면 쿼리에 lang=en을 더한다", async () => {
    const fetchMock = respond(fixture("transit.gwanghwamun-kspo.json"));
    await fetchTransit(GWANGHWAMUN, KSPO, { restKey: KEY, fetch: fetchMock, lang: "en" });

    const url = new URL(String(fetchMock.mock.calls[0][0]));
    expect(url.searchParams.get("lang")).toBe("en");
    expect(url.searchParams.get("start_x")).toBe("126.9769");
  });

  it("lang 없이 부르면 쿼리에 lang 키가 없다", async () => {
    const fetchMock = respond(fixture("transit.gwanghwamun-kspo.json"));
    await fetchTransit(GWANGHWAMUN, KSPO, { restKey: KEY, fetch: fetchMock });

    const url = new URL(String(fetchMock.mock.calls[0][0]));
    expect(url.searchParams.has("lang")).toBe(false);
  });
});

describe("fetchWalk", () => {
  it("도보 경로 주소를 부르고 parseWalk이 읽을 수 있는 JSON을 돌려준다", async () => {
    const fetchMock = respond(fixture("walk.origin.gwanghwamun-kspo.json"));
    const raw = await fetchWalk(GWANGHWAMUN, KSPO, { restKey: KEY, fetch: fetchMock });

    const url = new URL(String(fetchMock.mock.calls[0][0]));
    expect(url.origin + url.pathname).toBe("https://dapi.kakao.com/v2/routing/walk");
    expect(url.searchParams.get("start_x")).toBe("126.9769");
    expect(url.searchParams.get("end_y")).toBe("37.5194");
    expect(parseWalk(raw)?.exitNo).toBe("2");
  });
});

describe("오류 변환", () => {
  it("5초 안에 응답이 없으면 요청을 끊고 UPSTREAM_TIMEOUT(다시 시도 가능)을 던진다", async () => {
    vi.useFakeTimers();
    const fetchMock = hang();
    const settled = vi.fn();
    const call = fetchTransit(GWANGHWAMUN, KSPO, { restKey: KEY, fetch: fetchMock });
    call.then(settled, settled);

    await vi.advanceTimersByTimeAsync(4999);
    expect(settled).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    await expect(call).rejects.toMatchObject({ name: "KakaoError", code: "UPSTREAM_TIMEOUT", retryable: true });
    expect(fetchMock.mock.calls[0][1]?.signal?.aborted).toBe(true);
  });

  it("HTTP 429는 RATE_LIMITED", async () => {
    const call = fetchTransit(GWANGHWAMUN, KSPO, { restKey: KEY, fetch: respond({ message: "too many" }, 429) });
    await expect(call).rejects.toMatchObject({ code: "RATE_LIMITED" });
  });

  it("본문의 code가 -10이면 HTTP 상태와 상관없이 RATE_LIMITED", async () => {
    const body = { code: -10, msg: "API limit has been exceeded." };
    const call = fetchWalk(GWANGHWAMUN, KSPO, { restKey: KEY, fetch: respond(body, 400) });
    await expect(call).rejects.toMatchObject({ code: "RATE_LIMITED" });
  });

  it("HTTP 5xx는 UPSTREAM_ERROR(다시 시도 가능)", async () => {
    const call = fetchTransit(GWANGHWAMUN, KSPO, { restKey: KEY, fetch: respond({ message: "down" }, 503) });
    await expect(call).rejects.toMatchObject({ code: "UPSTREAM_ERROR", retryable: true });
  });

  it("HTTP 401은 UPSTREAM_ERROR(다시 시도해도 같음)이고 오류 문장에 키가 없다", async () => {
    const body = { errorType: "AccessDeniedError", message: `wrong appKey(${KEY}) format` };
    const err = await fetchTransit(GWANGHWAMUN, KSPO, { restKey: KEY, fetch: respond(body, 401) }).catch((e) => e);
    expect(err).toBeInstanceOf(KakaoError);
    expect(err).toMatchObject({ code: "UPSTREAM_ERROR", retryable: false });
    expect(err.message).not.toContain(KEY);
  });

  it("네트워크 오류는 UPSTREAM_ERROR(다시 시도 가능)", async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => {
      throw new TypeError("fetch failed");
    });
    const call = fetchTransit(GWANGHWAMUN, KSPO, { restKey: KEY, fetch: fetchMock });
    await expect(call).rejects.toMatchObject({ code: "UPSTREAM_ERROR", retryable: true });
  });

  it("200인데 본문이 JSON이 아니면 UPSTREAM_ERROR", async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => new Response("<html>gateway</html>", { status: 200 }));
    const call = fetchTransit(GWANGHWAMUN, KSPO, { restKey: KEY, fetch: fetchMock });
    await expect(call).rejects.toMatchObject({ code: "UPSTREAM_ERROR" });
  });
});
