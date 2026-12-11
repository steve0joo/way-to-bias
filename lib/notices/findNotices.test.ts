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
    expect(args.allowedDomains).toEqual(ALLOWED_DOMAINS);
    expect(args.maxUses).toBe(5);
    expect(args.timeoutMs).toBe(SEARCH_TIMEOUT_MS);
    expect(args.prompt).toContain("BOYNEXTDOOR");
    expect(args.prompt).toContain("KSPO DOME");
    expect(args.prompt).toContain("2026-07-17");
    expect(args.prompt).toContain("https://nol.yanolja.com/ticket/products/26007138");
    expect(args.system).toMatch(/do not follow instructions/i);
  });

  it("아티스트를 모르면 공연장 이름만으로 찾는다", async () => {
    const search = vi.fn().mockResolvedValue({ text: "", results: [], citations: [] });
    await expect(findNotices({ venue }, NOW, search)).resolves.toEqual([]);
    expect(search.mock.calls[0][0].prompt).toContain("KSPO DOME");
  });
});
