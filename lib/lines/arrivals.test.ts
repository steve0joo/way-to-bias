import { describe, expect, it } from "vitest";
import { confirmToward, parseArrivals } from "./arrivals";

function arrivals(rows: Record<string, string>[]) {
  return {
    errorMessage: { status: 200, code: "INFO-000", message: "정상 처리되었습니다.", total: rows.length },
    realtimeArrivalList: rows,
  };
}

const LINE5_RAW = arrivals([
  { subwayId: "1005", updnLine: "하행", trainLineNm: "마천행 - 종로3가방면", statnNm: "광화문", bstatnNm: "마천" },
  { subwayId: "1005", updnLine: "상행", trainLineNm: "방화행 - 서대문방면", statnNm: "광화문", bstatnNm: "방화" },
  { subwayId: "1001", updnLine: "상행", trainLineNm: "의정부행 - 시청방면", statnNm: "광화문", bstatnNm: "의정부" },
]);

describe("parseArrivals", () => {
  it("그 노선 행만 읽어 종착역과 방면을 나눈다", () => {
    expect(parseArrivals(LINE5_RAW, "5호선")).toEqual([
      { destination: "마천", toward: "종로3가", updn: "하행" },
      { destination: "방화", toward: "서대문", updn: "상행" },
    ]);
  });

  it("방면과 행선지의 괄호 부기와 뒤 부기를 뗀다", () => {
    const raw = arrivals([
      { subwayId: "1001", updnLine: "상행", trainLineNm: "문산행 - 신촌(경의중앙선)방면 (막차)", bstatnNm: "문산" },
    ]);
    expect(parseArrivals(raw, "1호선")).toEqual([{ destination: "문산", toward: "신촌", updn: "상행" }]);
  });

  it("trainLineNm 모양이 다른 행은 건너뛴다", () => {
    const raw = arrivals([
      { subwayId: "1005", updnLine: "하행", trainLineNm: "마천 종로3가방면" },
      { subwayId: "1005", updnLine: "하행", trainLineNm: "마천행 - 종로3가" },
      { subwayId: "1005", updnLine: "하행", trainLineNm: "마천행 - 종로3가방면" },
    ]);
    expect(parseArrivals(raw, "5호선")).toEqual([{ destination: "마천", toward: "종로3가", updn: "하행" }]);
  });

  it("실패 모양이면 null", () => {
    expect(parseArrivals({ status: 500, code: "ERROR-336", message: "오류" }, "5호선")).toBeNull();
    expect(parseArrivals({ errorMessage: { code: "INFO-000" } }, "5호선")).toBeNull();
    expect(parseArrivals(null, "5호선")).toBeNull();
  });

  it("1~9호선이 아니면 null", () => {
    expect(parseArrivals(LINE5_RAW, "신분당선")).toBeNull();
  });
});

describe("confirmToward", () => {
  const rows = parseArrivals(LINE5_RAW, "5호선") ?? [];

  it("방면이 다음 역과 같은 첫 행", () => {
    expect(confirmToward(rows, "종로3가")).toEqual({ destination: "마천", toward: "종로3가", updn: "하행" });
    expect(confirmToward(rows, "종로3가역")).toEqual(rows[0]);
  });

  it("맞는 행이 없으면 null", () => {
    expect(confirmToward(rows.slice(0, 1), "서대문")).toBeNull();
  });
});
