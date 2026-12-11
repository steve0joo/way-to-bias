import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import keywordFixture from "@/tests/fixtures/kakao/keyword.gwanghwamun.json";
import placesMock from "@/mocks/places.json";
import { GET } from "./route";

const englishFixture = {
  ...keywordFixture,
  documents: keywordFixture.documents.map((doc, i) => ({ ...doc, place_name: `English Place ${i}` })),
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

function placesRequest(query?: string): Request {
  const url = new URL("http://localhost/api/places");
  if (query !== undefined) url.searchParams.set("q", query);
  return new Request(url);
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("MOCK_MODE", () => {
  beforeEach(() => {
    vi.stubEnv("MOCK_MODE", "1");
  });

  it("serves the places mock", async () => {
    const body = await (await GET(new Request("http://localhost/api/places?q=Gwanghwamun"))).json();
    expect(body.places[0].labelKo).toBe("광화문광장");
  });

  it("returns the mock body without calling fetch", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const body = await (await GET(placesRequest("Gwanghwamun"))).json();
    expect(body).toEqual(placesMock);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("real search", () => {
  beforeEach(() => {
    vi.stubEnv("MOCK_MODE", "");
    vi.stubEnv("KAKAO_REST_KEY", "test-key");
  });

  it.each([
    ["missing", undefined],
    ["blank", "  "],
    ["over 100 characters", "a".repeat(101)],
  ])("rejects a %s query with BAD_INPUT", async (_name, query) => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const res = await GET(placesRequest(query));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toMatchObject({ code: "BAD_INPUT", messageEn: "Type a place name to search." });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("pairs English names from the lang=en call", async () => {
    const fetchMock = vi.fn(async (url: string) =>
      jsonResponse(new URL(url).searchParams.get("lang") === "en" ? englishFixture : keywordFixture),
    );
    vi.stubGlobal("fetch", fetchMock);
    const res = await GET(placesRequest(" 광화문 "));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.query).toBe("광화문");
    expect(body.places[0]).toMatchObject({ label: "English Place 0", labelKo: "광화문광장" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    for (const [, init] of fetchMock.mock.calls as unknown as [string, RequestInit][]) {
      expect(new Headers(init.headers).get("Authorization")).toBe("KakaoAK test-key");
    }
  });

  it("falls back to Korean names when only the English call fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        new URL(url).searchParams.get("lang") === "en" ? jsonResponse({}, 500) : jsonResponse(keywordFixture),
      ),
    );
    const res = await GET(placesRequest("광화문"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.places[0]).toMatchObject({ label: "광화문광장", labelKo: "광화문광장" });
  });

  it("returns 200 with an empty list when nothing is found", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({ documents: [], meta: {} })));
    const res = await GET(placesRequest("nowhere"));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ query: "nowhere", places: [] });
  });

  it("maps a Korean call rate limit to RATE_LIMITED", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        new URL(url).searchParams.get("lang") === "en" ? jsonResponse(englishFixture) : jsonResponse({}, 429),
      ),
    );
    const res = await GET(placesRequest("광화문"));
    expect(res.status).toBe(429);
    expect((await res.json()).error.code).toBe("RATE_LIMITED");
  });

  it("returns INTERNAL without naming the env var when the key is missing", async () => {
    vi.stubEnv("KAKAO_REST_KEY", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const res = await GET(placesRequest("광화문"));
    expect(res.status).toBe(500);
    const text = await res.text();
    expect(JSON.parse(text).error.code).toBe("INTERNAL");
    expect(text).not.toContain("KAKAO_REST_KEY");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
