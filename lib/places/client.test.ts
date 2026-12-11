import { describe, expect, it, vi } from "vitest";
import { searchKeyword } from "./client";

const KEY = "test-rest-key";

describe("searchKeyword", () => {
  it("키워드 검색 주소를 검색어, 5개 제한, REST 키 헤더로 부르고 응답 JSON을 돌려준다", async () => {
    const body = { documents: [{ id: "1", place_name: "광화문광장", x: "126.9769", y: "37.5726" }] };
    const fetchMock = vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body), { status: 200 }));

    const raw = await searchKeyword("Gwanghwamun Square", { restKey: KEY, fetch: fetchMock });

    const [input, init] = fetchMock.mock.calls[0];
    const url = new URL(String(input));
    expect(url.origin + url.pathname).toBe("https://dapi.kakao.com/v2/local/search/keyword.json");
    expect(url.searchParams.get("query")).toBe("Gwanghwamun Square");
    expect(url.searchParams.get("size")).toBe("5");
    expect(new Headers(init?.headers).get("Authorization")).toBe(`KakaoAK ${KEY}`);
    expect(raw).toEqual(body);
  });

  it("카카오 오류는 경로 클라이언트와 같은 KakaoError로 던진다", async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => new Response(JSON.stringify({ code: -10 }), { status: 429 }));
    const call = searchKeyword("Gwanghwamun", { restKey: KEY, fetch: fetchMock });
    await expect(call).rejects.toMatchObject({ name: "KakaoError", code: "RATE_LIMITED" });
  });
});
