import { describe, expect, it } from "vitest";
import { extractPosterImageUrl, extractText, MAX_NOTICE_CHARS } from "./extract";

describe("extractText", () => {
  it("drops scripts, styles and tags and keeps visible text", () => {
    const html = `<html><head><title>T</title><style>.a{color:red}</style><script>var x="출구";</script></head>
      <body><h1>공지</h1><p>신분증을   지참<br>바랍니다</p><noscript>JS 필요</noscript></body></html>`;
    expect(extractText(html)).toBe("T 공지 신분증을 지참 바랍니다");
  });

  it("decodes common entities", () => {
    expect(extractText("<p>A &amp; B &lt;C&gt; &quot;D&quot; &#39;E&#39; &#xAC00; &#44032;&nbsp;F</p>")).toBe(`A & B <C> "D" 'E' 가 가 F`);
  });

  it("caps the length", () => {
    expect(extractText(`<p>${"가".repeat(MAX_NOTICE_CHARS + 50)}</p>`)).toHaveLength(MAX_NOTICE_CHARS);
  });
});

describe("pickNoticeSection", () => {
  it("starts at the notice heading and drops the menu before it", async () => {
    const { pickNoticeSection } = await import("./extract");
    expect(pickNoticeSection("마이 찜 장바구니 공지사항 상품상세 필수 확인 사항 * 신분증을 지참 티켓 수령 방법 모바일")).toBe(
      "필수 확인 사항 * 신분증을 지참 티켓 수령 방법 모바일",
    );
  });

  it("keeps the whole text when there is no notice heading", async () => {
    const { pickNoticeSection } = await import("./extract");
    expect(pickNoticeSection("입장 안내 본문")).toBe("입장 안내 본문");
  });
});

describe("extractPosterImageUrl", () => {
  const PAGE = "https://nol.yanolja.com/ticket/products/26007138";
  const IMAGE = "https://ticketimage.interpark.com/Play/image/large/26/26007138_p.gif";

  it("reads the og:image address of the ticket page", () => {
    const html = `<head><meta property="og:image:alt" content="BOYNEXTDOOR"/><meta property="og:image" content="${IMAGE}"/></head>`;
    expect(extractPosterImageUrl(html, PAGE)).toBe(IMAGE);
  });

  it("accepts content before property and decodes entities", () => {
    const html = `<meta content="https://img.example.com/p.jpg?w=1&amp;h=2" property='og:image'>`;
    expect(extractPosterImageUrl(html, PAGE)).toBe("https://img.example.com/p.jpg?w=1&h=2");
  });

  it("resolves a relative address against the page", () => {
    expect(extractPosterImageUrl(`<meta property="og:image" content="/img/p.jpg">`, PAGE)).toBe("https://nol.yanolja.com/img/p.jpg");
  });

  it("returns null without an https og:image", () => {
    expect(extractPosterImageUrl("<p>no meta</p>", PAGE)).toBeNull();
    expect(extractPosterImageUrl(`<meta property="og:image" content="http://img.example.com/p.jpg">`, PAGE)).toBeNull();
    expect(extractPosterImageUrl(`<meta property="og:image" content="javascript:alert(1)">`, PAGE)).toBeNull();
    expect(extractPosterImageUrl(`<meta property="og:image" content="">`, PAGE)).toBeNull();
  });
});
