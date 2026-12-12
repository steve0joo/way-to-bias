import { describe, expect, it } from "vitest";
import { loopSide } from "./loop";

describe("loopSide", () => {
  it("2호선 순환 구간에서 방향 1은 내선순환을 따르고 외선순환을 피한다", () => {
    expect(loopSide("2호선", "을지로입구", "왕십리", "1")).toEqual({
      follow: { ko: "내선순환", en: "Inner Circle Line" },
      avoid: { ko: "외선순환", en: "Outer Circle Line" },
    });
  });

  it("방향 2는 외선순환을 따르고 내선순환을 피한다", () => {
    const side = loopSide("2호선", "왕십리", "을지로입구", "2");
    expect(side?.follow.ko).toBe("외선순환");
    expect(side?.avoid.ko).toBe("내선순환");
  });

  it("2호선이 아니면 null이다", () => {
    expect(loopSide("5호선", "광화문", "올림픽공원", "1")).toBeNull();
  });

  it("타는 역이나 내리는 역이 지선에 있으면 null이다", () => {
    expect(loopSide("2호선", "성수", "신설동", "1")).toBeNull();
    expect(loopSide("2호선", "까치산역", "신도림", "2")).toBeNull();
  });
});
