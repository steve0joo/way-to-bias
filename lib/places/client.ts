import { kakaoGet, type KakaoClientOptions } from "@/lib/directions/client";

/** 카카오 로컬 키워드 검색. 응답은 parsePlaces에 넘긴다. */
export function searchKeyword(query: string, options: KakaoClientOptions): Promise<unknown> {
  return kakaoGet("/v2/local/search/keyword.json", { query, size: "5" }, options);
}
