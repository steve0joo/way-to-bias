import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(__dirname, "globals.css"), "utf8");

describe("globals.css", () => {
  it("breaks Korean text between words and long names anywhere they would spill", () => {
    expect(css).toMatch(/:lang\(ko\)\s*\{[^}]*word-break:\s*keep-all/);
    expect(css).toMatch(/body\s*\{[^}]*overflow-wrap:\s*anywhere/);
  });
});
