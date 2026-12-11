import { describe, expect, it } from "vitest";
import { exitFromGuidance } from "./exitFromGuidance";

describe("exitFromGuidance", () => {
  it("도착 안내문에서 출구 번호를 뽑는다", () => {
    expect(exitFromGuidance("올림픽공원역 4번 출구까지 역사 내 이동")).toBe("4");
  });

  it("출발 안내문에서 출구 번호를 뽑는다", () => {
    expect(exitFromGuidance("광화문역 2번 출구로 진입하여 역사 내 이동")).toBe("2");
  });

  it("2-1 같은 가지 출구 번호를 그대로 뽑는다", () => {
    expect(exitFromGuidance("2-1번 출구 진출 후 30m 이동")).toBe("2-1");
  });

  it("출구가 없는 문장은 null", () => {
    expect(exitFromGuidance("오른쪽길로 253m 이동")).toBeNull();
  });

  it("두 자리 출구 번호", () => {
    expect(exitFromGuidance("홍대입구역 8번 출구로 진입하여 역사 내 이동")).toBe("8");
    expect(exitFromGuidance("강남역 11번 출구 진출 후 10m 이동")).toBe("11");
  });
});
