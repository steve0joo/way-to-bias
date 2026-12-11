import { describe, expect, it } from "vitest";
import { extractText, MAX_NOTICE_CHARS } from "./extract";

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
