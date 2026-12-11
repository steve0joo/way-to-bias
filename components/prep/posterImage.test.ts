import { describe, expect, it } from "vitest";
import { topCropBox } from "./posterImage";

describe("topCropBox", () => {
  it("keeps a normal poster whole", () => {
    expect(topCropBox(1000, 1400)).toBeNull();
    expect(topCropBox(1400, 1000)).toBeNull();
    expect(topCropBox(750, 1500)).toBeNull();
  });

  it("crops the top of a very tall detail page so text stays readable", () => {
    expect(topCropBox(750, 20445)).toEqual({ sx: 0, sy: 0, sw: 750, sh: 1125 });
  });
});
