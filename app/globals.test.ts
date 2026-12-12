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

  it("scrolls the page smoothly unless reduced motion is asked for", () => {
    expect(css).toMatch(/html\s*\{[^}]*scroll-behavior:\s*smooth/);
    expect(css).toMatch(/prefers-reduced-motion: reduce\)\s*\{[\s\S]*scroll-behavior:\s*auto !important/);
  });

  describe("device frame", () => {
    const rule = (selector: string) => css.match(new RegExp(`\\${selector}\\s*\\{([^}]*)\\}`))?.[1] ?? "";

    it("keeps the bezel outside the screen so a --frame-height page fits without scrolling", () => {
      expect(rule(".device-frame")).toMatch(/box-sizing:\s*content-box/);
      expect(rule(".device-frame")).toMatch(/border:\s*var\(--frame-bezel\)/);
      expect(css).toMatch(/--frame-height:\s*min\(844px,\s*calc\(100dvh - 2 \* var\(--spacing-section\) - 2 \* var\(--frame-bezel\) - var\(--frame-status-bar\)\)\)/);
    });

    it("draws the bezel in black like a phone", () => {
      expect(css).toMatch(/--color-device-frame:\s*#000000/);
      expect(rule(".device-frame")).toMatch(/border:\s*var\(--frame-bezel\) solid var\(--color-device-frame\)/);
    });

    it("leaves a status-bar gap above the screen so the header clears the rounded corner", () => {
      expect(css).toMatch(/--frame-status-bar:\s*var\(--spacing-gutter-lg\)/);
      expect(rule(".device-frame")).toMatch(/padding-top:\s*var\(--frame-status-bar\)/);
    });

    it("gives no scrollbar any width inside the phone frame", () => {
      expect(css).toMatch(/\.device-frame \*\s*\{[^}]*scrollbar-width:\s*none/);
      expect(css).toMatch(/\.device-frame \*::-webkit-scrollbar\s*\{[^}]*display:\s*none/);
    });

    it("scrolls smoothly inside the phone screen", () => {
      expect(rule(".device-screen")).toMatch(/scroll-behavior:\s*smooth/);
    });

    it("does not chain the phone screen's scrolling to the page", () => {
      expect(rule(".device-screen")).toMatch(/overscroll-behavior:\s*contain/);
    });
  });
});
