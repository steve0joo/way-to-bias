import { describe, expect, it } from "vitest";
import { posterFocusClass, topCropBox } from "./posterImage";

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

describe("posterFocusClass", () => {
  it("shows the top of a very tall detail page, where the title poster is", () => {
    expect(posterFocusClass(750, 20445)).toBe("object-top");
  });

  it("keeps a normal poster centred", () => {
    expect(posterFocusClass(1000, 1400)).toBe("object-center");
    expect(posterFocusClass(750, 1500)).toBe("object-center");
  });
});
