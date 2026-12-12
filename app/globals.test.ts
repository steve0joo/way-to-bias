import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(__dirname, "globals.css"), "utf8");

describe("globals.css", () => {
  it("breaks Korean text between words and only breaks a word that would spill", () => {
    expect(css).toMatch(/:lang\(ko\)\s*\{[^}]*word-break:\s*keep-all/);
    expect(css).toMatch(/body\s*\{[^}]*overflow-wrap:\s*break-word/);
    expect(css).not.toMatch(/overflow-wrap:\s*anywhere/);
  });

  describe("device frame", () => {
    const rule = (selector: string) => css.match(new RegExp(`\\${selector}\\s*\\{([^}]*)\\}`))?.[1] ?? "";

    it("keeps the bezel outside the screen so a --frame-height page fits without scrolling", () => {
      expect(rule(".device-frame")).toMatch(/box-sizing:\s*content-box/);
      expect(rule(".device-frame")).toMatch(/border:\s*var\(--frame-bezel\)/);
      expect(css).toMatch(/--frame-height:\s*min\(844px,\s*calc\(100dvh - 2 \* var\(--spacing-section\) - 2 \* var\(--frame-bezel\)\)\)/);
    });

    it("scrolls the screen like a phone: no desktop scrollbar, no scroll chaining to the page", () => {
      expect(rule(".device-screen")).toMatch(/scrollbar-width:\s*none/);
      expect(rule(".device-screen")).toMatch(/overscroll-behavior:\s*contain/);
      expect(css).toMatch(/\.device-screen::-webkit-scrollbar\s*\{[^}]*display:\s*none/);
    });
  });
});
