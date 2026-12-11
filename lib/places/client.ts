import { kakaoGet, withLang, type KakaoClientOptions, type KakaoLangOption } from "@/lib/directions/client";

export function searchKeyword(query: string, options: KakaoClientOptions & KakaoLangOption): Promise<unknown> {
  const { lang, ...clientOptions } = options;
  return kakaoGet("/v2/local/search/keyword.json", withLang({ query, size: "5" }, lang), clientOptions);
}
