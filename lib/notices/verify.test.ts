import { describe, expect, it } from "vitest";
import type { SearchResult } from "@/lib/llm/claude";
import { categoryOf, parseNoticeUrl, verifyNotices } from "./verify";

const FOUND_AT = "2026-12-12T03:00:00.000Z";

describe("parseNoticeUrl", () => {
  it("위버스 공지, 위버스 샵 공지, NOL 공연 상세 주소만 id를 만든다", () => {
    expect(parseNoticeUrl("https://weverse.io/boynextdoor/notice/35805")).toBe("weverse:boynextdoor:35805");
    expect(parseNoticeUrl("https://weverse.io/boynextdoor/notice/37500?hl=ko")).toBe("weverse:boynextdoor:37500");
    expect(parseNoticeUrl("https://shop.weverse.io/en/shop/USD/artists/112/notices/13769")).toBe("weverse-shop:13769");
    expect(parseNoticeUrl("https://nol.yanolja.com/ticket/products/26007138")).toBe("nol:26007138");
  });

  it("팬 글, 판매 페이지, 다른 사이트, http 주소는 버린다", () => {
    expect(parseNoticeUrl("https://weverse.io/boynextdoor/fanpost/3-233894970")).toBeNull();
    expect(parseNoticeUrl("https://shop.weverse.io/en/shop/USD/artists/112/sales/63429")).toBeNull();
    expect(parseNoticeUrl("https://weverse.io.evil.com/boynextdoor/notice/1")).toBeNull();
    expect(parseNoticeUrl("http://weverse.io/boynextdoor/notice/1")).toBeNull();
    expect(parseNoticeUrl("not a url")).toBeNull();
  });

  it("확인된 두 공연장의 공식 시설 페이지만 추가 출처로 허용한다", () => {
    expect(parseNoticeUrl("https://www.ksponco.or.kr/olympicpark/menu.es?mid=a20106010000")).toBe("venue:kspo-dome:park-facilities");
    expect(parseNoticeUrl("https://www.sisul.or.kr/open_content/skydome/introduce/facility.jsp")).toBe("venue:gocheok-sky-dome:facility-guide");
    expect(parseNoticeUrl("https://ksponco.or.kr.evil.example/olympicpark/menu.es?mid=a20106010000")).toBeNull();
    expect(parseNoticeUrl("https://www.ksponco.or.kr/unknown/page")).toBeNull();
  });
});

describe("categoryOf", () => {
  it("제목과 인용 낱말로 카테고리를 정한다", () => {
    expect(categoryOf("Official Merch Pickup Guide", [])).toBe("md");
    expect(categoryOf("공연 안내", ["현장에서 본인확인을 진행합니다"])).toBe("entry");
    expect(categoryOf("IN ASIA Ticket Information", [])).toBe("ticket");
    expect(categoryOf("Schedule change", [])).toBe("schedule");
    expect(categoryOf("Olympic Park facilities", ["Lockers are available at the information center."])).toBe("facility");
    expect(categoryOf("Announcement", ["Hello"])).toBe("other");
  });

  it("제목의 낱말이 인용보다 먼저다", () => {
    expect(categoryOf("Official Merch Pickup Guide", ["입장 시 본인 확인"])).toBe("md");
  });
});

const search = (over: Partial<SearchResult> = {}): SearchResult => ({
  text: "model text is never used",
  results: [
    { url: "https://weverse.io/boynextdoor/notice/35805", title: "[NOTICE] KNOCK ON Vol.2 IN SEOUL Announcement" },
    { url: "https://nol.yanolja.com/ticket/products/26007138", title: "BOYNEXTDOOR TOUR IN SEOUL 콘서트 일정 및 예매" },
  ],
  citations: [
    { url: "https://weverse.io/boynextdoor/notice/35805", title: null, citedText: "▶ Concert Title: BOYNEXTDOOR TOUR" },
    { url: "https://weverse.io/boynextdoor/notice/35805", title: null, citedText: "▶ Concert Title: BOYNEXTDOOR TOUR" },
    { url: "https://nol.yanolja.com/ticket/products/26007138", title: "NOL", citedText: "현장에서 본인확인을 진행합니다." },
    { url: "https://weverse.io/boynextdoor/fanpost/3-1", title: "fan", citedText: "fan text" },
    { url: "https://weverse.io/boynextdoor/notice/1", title: "empty", citedText: "   " },
  ],
  ...over,
});

describe("verifyNotices", () => {
  it("인용된 공식 공지만 남기고 같은 인용은 한 번만 쓴다", () => {
    expect(verifyNotices(search(), FOUND_AT)).toEqual([
      {
        id: "weverse:boynextdoor:35805",
        url: "https://weverse.io/boynextdoor/notice/35805",
        title: "[NOTICE] KNOCK ON Vol.2 IN SEOUL Announcement",
        category: "other",
        quotes: ["▶ Concert Title: BOYNEXTDOOR TOUR"],
        foundAt: FOUND_AT,
      },
      {
        id: "nol:26007138",
        url: "https://nol.yanolja.com/ticket/products/26007138",
        title: "BOYNEXTDOOR TOUR IN SEOUL 콘서트 일정 및 예매",
        category: "ticket",
        quotes: ["현장에서 본인확인을 진행합니다."],
        foundAt: FOUND_AT,
      },
    ]);
  });

  it("검색 결과에 제목이 없으면 인용 제목, 그것도 없으면 주소를 쓴다", () => {
    const r = search({ results: [] });
    const [weverse, nol] = verifyNotices(r, FOUND_AT);
    expect(weverse.title).toBe("https://weverse.io/boynextdoor/notice/35805");
    expect(nol.title).toBe("NOL");
  });

  it("인용되지 않은 검색 결과는 공지가 되지 못한다", () => {
    expect(verifyNotices(search({ citations: [] }), FOUND_AT)).toEqual([]);
  });

  it("공지는 최대 10개, 공지마다 인용은 최대 5개", () => {
    const citations = Array.from({ length: 12 }, (_, i) =>
      Array.from({ length: 7 }, (_, j) => ({ url: `https://weverse.io/a/notice/${i}`, title: null, citedText: `q${j}` })),
    ).flat();
    const out = verifyNotices({ text: "", results: [], citations }, FOUND_AT);
    expect(out).toHaveLength(10);
    expect(out[0].quotes).toHaveLength(5);
  });
});
