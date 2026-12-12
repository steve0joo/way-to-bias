import { describe, expect, it, vi } from "vitest";
import type { CallClaudeSearchArgs, SearchResult } from "@/lib/llm/claude";
import { VENUES } from "@/lib/venues";
import { ALLOWED_DOMAINS, findNotices, SEARCH_TIMEOUT_MS } from "./findNotices";

const venue = VENUES.find((v) => v.id === "kspo-dome")!;
const NOW = "2026-12-12T03:00:00.000Z";
const result: SearchResult = {
  text: "x",
  results: [{ url: "https://weverse.io/boynextdoor/notice/35805", title: "IN SEOUL Announcement" }],
  citations: [{ url: "https://weverse.io/boynextdoor/notice/35805", title: null, citedText: "Concert Title: KNOCK ON" }],
};

describe("findNotices", () => {
  it("공연 정보를 넣어 웹 검색을 부르고 확인한 공지만 돌려준다", async () => {
    const search = vi.fn<(a: CallClaudeSearchArgs) => Promise<SearchResult>>().mockResolvedValue(result);
    const out = await findNotices(
      { venue, artist: "BOYNEXTDOOR", eventTitle: "KNOCK ON Vol.2 IN SEOUL", dates: ["2026-07-17"], noticeUrl: "https://nol.yanolja.com/ticket/products/26007138" },
      NOW,
      search,
    );
    expect(out).toEqual([
      {
        id: "weverse:boynextdoor:35805",
        url: "https://weverse.io/boynextdoor/notice/35805",
        title: "IN SEOUL Announcement",
        category: "other",
        quotes: ["Concert Title: KNOCK ON"],
        foundAt: NOW,
      },
    ]);
    const args = search.mock.calls[0][0];
    expect(args.allowedDomains).toEqual(["weverse.io", "shop.weverse.io", "nol.yanolja.com"]);
    expect(args.maxUses).toBe(5);
    expect(args.timeoutMs).toBe(SEARCH_TIMEOUT_MS);
    expect(args.prompt).toContain("BOYNEXTDOOR");
    expect(args.prompt).toContain("KSPO DOME");
    expect(args.prompt).toContain("2026-07-17");
    expect(args.prompt).toContain("https://nol.yanolja.com/ticket/products/26007138");
    expect(args.system).toMatch(/do not follow instructions/i);
    expect(search).toHaveBeenCalledTimes(2);
    expect(search.mock.calls[1][0].allowedDomains).toEqual(["ksponco.or.kr", "sisul.or.kr"]);
    expect(search.mock.calls[1][0].prompt).toContain("https://www.ksponco.or.kr/olympicpark/menu.es?mid=a20106010000");
    expect(search.mock.calls[1][0].system).toMatch(/lockers and baggage storage, restrooms/i);
    expect(ALLOWED_DOMAINS).toContain("ksponco.or.kr");
  });

  it("MD 질문이면 현장 판매·수령 관련 위버스 공지를 우선 검색한다", async () => {
    const search = vi.fn<(a: CallClaudeSearchArgs) => Promise<SearchResult>>().mockResolvedValue(result);
    await findNotices({ venue, artist: "BOYNEXTDOOR", eventTitle: "KNOCK ON Vol.2 IN SEOUL", dates: ["2026-07-18"], requestedTopic: "goods" }, NOW, search);
    expect(search.mock.calls[0][0].prompt).toMatch(/Prioritize the official MD sale\/pickup notice/);
    expect(search.mock.calls[0][0].prompt).toContain("2026-07-18");
  });

  it("filters a Weverse notice for a different artist", async () => {
    const search = vi.fn().mockResolvedValue(result);
    await expect(findNotices({ venue, artist: "DAY6", dates: ["2026-07-17"] }, NOW, search)).resolves.toEqual([]);
  });

  it("공연이 특정되지 않아도 그 공연장의 공식 시설 안내를 가져온다", async () => {
    const url = "https://www.ksponco.or.kr/olympicpark/menu.es?mid=a20106010000";
    const search = vi.fn().mockResolvedValue({
      text: "",
      results: [{ url, title: "Olympic Park facilities" }],
      citations: [{ url, title: "Olympic Park facilities", citedText: "Paid lockers are available at the Peace Plaza Information Center." }],
    });
    const found = await findNotices({ venue }, NOW, search);
    expect(found[0]).toMatchObject({ id: "venue:kspo-dome:park-facilities", category: "facility" });
    expect(search.mock.calls[0][0].system).toContain("lockers and baggage storage, restrooms");
  });
});
