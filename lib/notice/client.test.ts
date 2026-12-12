import { describe, expect, it, vi } from "vitest";
import { BOT_USER_AGENT, fetchNotice, fetchOfficialNotice, isAllowedNoticeUrl, NoticeError } from "./client";

const page = (body: string, init: ResponseInit = {}) => new Response(body, { status: 200, headers: { "content-type": "text/html" }, ...init });
const URL_OK = "https://nol.yanolja.com/ticket/products/26007138";

describe("isAllowedNoticeUrl", () => {
  it("accepts https NOL pages only", () => {
    expect(isAllowedNoticeUrl(URL_OK)).toBe(true);
    expect(isAllowedNoticeUrl("http://nol.yanolja.com/ticket/products/1")).toBe(false);
    expect(isAllowedNoticeUrl("https://evil.example.com/")).toBe(false);
    expect(isAllowedNoticeUrl("https://nol.yanolja.com.evil.com/")).toBe(false);
    expect(isAllowedNoticeUrl("https://user@nol.yanolja.com/")).toBe(false);
    expect(isAllowedNoticeUrl("https://nol.yanolja.com:8443/")).toBe(false);
    expect(isAllowedNoticeUrl("not a url")).toBe(false);
  });

  it("accepts Interpark and Melon ticket pages", () => {
    for (const u of [
      "https://tickets.interpark.com/goods/25000001",
      "https://ticket.interpark.com/Ticket/Goods/GoodsInfo.asp?GoodsCode=1",
      "https://ticket.melon.com/performance/index.htm?prodId=1",
    ]) {
      expect(isAllowedNoticeUrl(u)).toBe(true);
    }
    expect(isAllowedNoticeUrl("https://ticket.melon.com.evil.com/")).toBe(false);
  });

  it("rejects sites whose pages the server cannot read", () => {
    for (const u of ["https://ticket.yes24.com/Perf/1", "https://www.ticketlink.co.kr/product/1", "https://popga.co.kr/popup/12760"]) {
      expect(isAllowedNoticeUrl(u)).toBe(false);
    }
  });
});

describe("fetchNotice", () => {
  it("returns the url and extracted text", async () => {
    const f = vi.fn().mockResolvedValue(page("<p>입장 팔찌를 수령</p>"));
    expect(await fetchNotice(URL_OK, { fetch: f })).toEqual({ url: URL_OK, text: "입장 팔찌를 수령" });
    expect(f.mock.calls[0][1].redirect).toBe("manual");
  });

  it("adds the page's og:image as the poster image when there is one", async () => {
    const html = `<meta property="og:image" content="https://ticketimage.interpark.com/p.gif"><p>KSPO DOME</p>`;
    const f = vi.fn().mockResolvedValue(page(html));
    expect(await fetchNotice(URL_OK, { fetch: f, wholePage: true })).toEqual({
      url: URL_OK,
      text: "KSPO DOME",
      posterImageUrl: "https://ticketimage.interpark.com/p.gif",
    });
  });

  it("rejects a url that is not allowed without calling fetch", async () => {
    const f = vi.fn();
    await expect(fetchNotice("https://evil.example.com/", { fetch: f })).rejects.toMatchObject({ code: "BAD_INPUT" });
    expect(f).not.toHaveBeenCalled();
  });

  it("follows a redirect only to an allowed host", async () => {
    const ok = vi.fn()
      .mockResolvedValueOnce(new Response(null, { status: 302, headers: { location: "/ticket/products/2" } }))
      .mockResolvedValueOnce(page("<p>OK</p>"));
    expect((await fetchNotice(URL_OK, { fetch: ok })).text).toBe("OK");
    expect(ok.mock.calls[1][0]).toBe("https://nol.yanolja.com/ticket/products/2");

    const bad = vi.fn().mockResolvedValueOnce(new Response(null, { status: 302, headers: { location: "http://169.254.169.254/" } }));
    await expect(fetchNotice(URL_OK, { fetch: bad })).rejects.toMatchObject({ code: "UPSTREAM_ERROR" });
    expect(bad).toHaveBeenCalledTimes(1);
  });

  it("maps a non-200 response to UPSTREAM_ERROR", async () => {
    const f = vi.fn().mockResolvedValue(page("x", { status: 404 }));
    await expect(fetchNotice(URL_OK, { fetch: f })).rejects.toBeInstanceOf(NoticeError);
  });

  it("maps an abort to UPSTREAM_TIMEOUT", async () => {
    const f = vi.fn().mockRejectedValue(Object.assign(new Error("aborted"), { name: "TimeoutError" }));
    await expect(fetchNotice(URL_OK, { fetch: f })).rejects.toMatchObject({ code: "UPSTREAM_TIMEOUT", retryable: true });
  });

  it("rejects a page that is not html", async () => {
    const f = vi.fn().mockResolvedValue(new Response("{}", { status: 200, headers: { "content-type": "application/json" } }));
    await expect(fetchNotice(URL_OK, { fetch: f })).rejects.toMatchObject({ code: "UPSTREAM_ERROR" });
  });
});

describe("fetchNotice section", () => {
  it("returns only the notice section of the page", async () => {
    const f = vi.fn().mockResolvedValue(page("<nav>마이 찜</nav><h3>필수 확인 사항</h3><p>입장 팔찌</p>"));
    expect((await fetchNotice(URL_OK, { fetch: f })).text).toBe("필수 확인 사항 입장 팔찌");
  });

  it("returns the whole page when asked, so the venue line at the top is kept", async () => {
    const f = vi.fn().mockResolvedValue(page("<h1>BOYNEXTDOOR</h1><p>장소 KSPO DOME</p><h3>필수 확인 사항</h3><p>입장 팔찌</p>"));
    expect((await fetchNotice(URL_OK, { fetch: f, wholePage: true })).text).toBe("BOYNEXTDOOR 장소 KSPO DOME 필수 확인 사항 입장 팔찌");
  });
});

describe("fetchOfficialNotice", () => {
  const WEVERSE = "https://weverse.io/boynextdoor/notice/37500";

  it("reads an official notice page with an honest bot user agent", async () => {
    const f = vi.fn().mockResolvedValue(page("<h1>공식 상품 현장 판매</h1><p>KSPO DOME 만남의 광장</p>"));
    expect(await fetchOfficialNotice(WEVERSE, { fetch: f })).toEqual({ url: WEVERSE, text: "공식 상품 현장 판매 KSPO DOME 만남의 광장" });
    expect(f.mock.calls[0][1].headers["user-agent"]).toBe(BOT_USER_AGENT);
    expect(f.mock.calls[0][1].redirect).toBe("manual");
  });

  it("reads a whitelisted official venue facility page", async () => {
    const url = "https://www.ksponco.or.kr/olympicpark/menu.es?mid=a20106010000";
    const f = vi.fn().mockResolvedValue(page("<h1>공원 편의시설</h1><p>평화의광장 안내센터 물품보관함</p>"));
    expect(await fetchOfficialNotice(url, { fetch: f })).toEqual({ url, text: "공원 편의시설 평화의광장 안내센터 물품보관함" });
  });

  it("refuses pages that are not official notices, before and after a redirect", async () => {
    const f = vi.fn();
    await expect(fetchOfficialNotice("https://weverse.io/boynextdoor/fanpost/1", { fetch: f })).rejects.toMatchObject({ code: "BAD_INPUT" });
    expect(f).not.toHaveBeenCalled();
    const moved = vi.fn().mockResolvedValue(new Response("", { status: 302, headers: { location: "https://evil.example/" } }));
    await expect(fetchOfficialNotice(WEVERSE, { fetch: moved })).rejects.toMatchObject({ code: "UPSTREAM_ERROR" });
  });
});
