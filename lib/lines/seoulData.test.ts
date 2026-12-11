import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { normalizeName } from "@/lib/sign/normalize";
import { findStationCd, linesAtStation, parseStationList, parseTimetable, stationEnMap, weekTagFor } from "./seoulData";

function fixture(name: string): unknown {
  return JSON.parse(readFileSync(join(process.cwd(), "tests/fixtures/seoul", `${name}.json`), "utf8"));
}

type RawRows = { row: Record<string, string>[] };

function rawStations() {
  return (fixture("stations") as { SearchSTNBySubwayLineInfo: RawRows }).SearchSTNBySubwayLineInfo.row;
}

function timetableWith(rows: Record<string, string>[]) {
  return {
    SearchSTNTimeTableByIDService: {
      list_total_count: rows.length,
      RESULT: { CODE: "INFO-000", MESSAGE: "정상 처리되었습니다" },
      row: rows,
    },
  };
}

const BASE_ROW = {
  TRAIN_NO: "T-X01",
  ARRIVETIME: "05:22:30",
  LEFTTIME: "05:23:00",
  SUBWAYENAME: "마천",
  EXPRESS_YN: "G",
};

describe("parseStationList", () => {
  it("픽스처의 행을 모두 { cd, name, nameEn, lineNum }으로 읽는다", () => {
    const stations = parseStationList(fixture("stations"));
    expect(stations).not.toBeNull();
    expect(stations).toHaveLength(rawStations().length);
    expect(stations![0]).toEqual({ cd: "T-5-533", name: "광화문", nameEn: "Gwanghwamun", lineNum: "05호선" });
  });

  it("INFO-200이면 빈 목록이다", () => {
    expect(parseStationList(fixture("timetable.nodata"))).toEqual([]);
  });

  it("다른 결과 코드나 모양이 다르면 null이다", () => {
    expect(parseStationList({ RESULT: { CODE: "ERROR-500" } })).toBeNull();
    expect(parseStationList(null)).toBeNull();
    expect(parseStationList({})).toBeNull();
    expect(parseStationList("x")).toBeNull();
  });

  it("필요한 필드가 문자열이 아닌 행은 건너뛴다", () => {
    const raw = {
      SearchSTNBySubwayLineInfo: {
        RESULT: { CODE: "INFO-000" },
        row: [
          { STATION_CD: 1, STATION_NM: "광화문", STATION_NM_ENG: "Gwanghwamun", LINE_NUM: "05호선" },
          { STATION_CD: "T-1", STATION_NM: "광화문", STATION_NM_ENG: "Gwanghwamun", LINE_NUM: "05호선" },
        ],
      },
    };
    expect(parseStationList(raw)).toEqual([{ cd: "T-1", name: "광화문", nameEn: "Gwanghwamun", lineNum: "05호선" }]);
  });
});

describe("parseTimetable", () => {
  it("열차 번호와 행선지를 픽스처대로 읽고 시각을 초로 바꾼다", () => {
    const raw = fixture("timetable.gwanghwamun.1") as { SearchSTNTimeTableByIDService: RawRows };
    const rows = parseTimetable(raw);
    expect(rows).not.toBeNull();
    const expected = raw.SearchSTNTimeTableByIDService.row;
    expect(rows!.map((r) => r.trainNo)).toEqual(expected.map((r) => r.TRAIN_NO));
    expect(rows!.map((r) => r.destination)).toEqual(expected.map((r) => r.SUBWAYENAME));
    expect(rows![0].arriveSec).toBe(19350);
    expect(rows![0].departSec).toBe(19380);
    expect(rows![0].express).toBe(false);
    expect(rows![0].terminates).toBe(false);
  });

  it("출발 시각이 00:00:00인 행은 이 역에서 끝나는 열차다", () => {
    const base = { TRAIN_NO: "T-1", SUBWAYENAME: "홍대입구", EXPRESS_YN: "G" };
    const raw = {
      SearchSTNTimeTableByIDService: {
        RESULT: { CODE: "INFO-000" },
        row: [
          { ...base, ARRIVETIME: "24:00:00", LEFTTIME: "00:00:00" },
          { ...base, TRAIN_NO: "T-2", ARRIVETIME: "00:00:00", LEFTTIME: "05:30:00" },
          { ...base, TRAIN_NO: "T-3", ARRIVETIME: "05:40:00", LEFTTIME: "05:40:30" },
        ],
      },
    };
    expect(parseTimetable(raw)!.map((r) => r.terminates)).toEqual([true, false, false]);
  });

  it("INFO-200이면 빈 목록이다", () => {
    expect(parseTimetable(fixture("timetable.nodata"))).toEqual([]);
  });

  it("다른 결과 코드나 모양이 다르면 null이다", () => {
    expect(parseTimetable({ RESULT: { CODE: "ERROR-500" } })).toBeNull();
    expect(parseTimetable(null)).toBeNull();
    expect(parseTimetable({})).toBeNull();
    expect(parseTimetable("x")).toBeNull();
  });

  it("행선지의 괄호 부기를 뗀다", () => {
    const rows = parseTimetable(timetableWith([{ ...BASE_ROW, SUBWAYENAME: "광운대(급행)" }]));
    expect(rows![0].destination).toBe("광운대");
  });

  it("EXPRESS_YN이 G도 빈 문자열도 아니면 급행이다", () => {
    const rows = parseTimetable(
      timetableWith([
        { ...BASE_ROW, EXPRESS_YN: "D" },
        { ...BASE_ROW, EXPRESS_YN: "G" },
        { ...BASE_ROW, EXPRESS_YN: "" },
      ]),
    );
    expect(rows!.map((r) => r.express)).toEqual([true, false, false]);
  });

  it("24시 이후 시각도 그대로 계산하고, 시각 모양이 아닌 행은 뺀다", () => {
    const rows = parseTimetable(
      timetableWith([
        { ...BASE_ROW, TRAIN_NO: "T-LATE", ARRIVETIME: "24:10:00", LEFTTIME: "24:10:30" },
        { ...BASE_ROW, TRAIN_NO: "T-EMPTY", ARRIVETIME: "" },
      ]),
    );
    expect(rows!.map((r) => r.trainNo)).toEqual(["T-LATE"]);
    expect(rows![0].arriveSec).toBeGreaterThan(86400);
  });

  it("필요한 필드가 문자열이 아닌 행은 건너뛴다", () => {
    const rows = parseTimetable(timetableWith([{ ...BASE_ROW, TRAIN_NO: 7 as unknown as string }, BASE_ROW]));
    expect(rows).toHaveLength(1);
  });
});

describe("findStationCd", () => {
  const stations = parseStationList(fixture("stations"))!;

  it("카카오 노선 이름과 역 이름으로 역 코드를 찾는다", () => {
    expect(findStationCd(stations, "5호선", "광화문")).toBe("T-5-533");
  });

  it("환승역은 노선마다 다른 코드다", () => {
    const line2 = findStationCd(stations, "2호선", "신도림");
    const line1 = findStationCd(stations, "1호선", "신도림");
    expect(line2).not.toBeNull();
    expect(line1).not.toBeNull();
    expect(line2).not.toBe(line1);
  });

  it("역 이름은 정규화해서 비교한다", () => {
    expect(findStationCd(stations, "5호선", "광화문(세종문화회관)")).toBe("T-5-533");
    expect(findStationCd(stations, "5호선", "올림픽공원역")).toBe("T-5-548");
  });

  it("없는 노선이나 역은 null이다", () => {
    expect(findStationCd(stations, "신분당선", "강남")).toBeNull();
    expect(findStationCd(stations, "5호선", "구일")).toBeNull();
  });
});

describe("linesAtStation", () => {
  const stations = parseStationList(fixture("stations"))!;

  it("역에 서는 노선을 역 정보 순서대로 1~9호선은 노선 데이터 이름으로 준다", () => {
    expect(linesAtStation(stations, "청구")).toEqual([
      { ko: "5호선", en: "Line 5" },
      { ko: "6호선", en: "Line 6" },
    ]);
  });

  it("1~9호선 밖의 노선은 열린데이터 이름을 한국어·영어 자리에 그대로 쓴다", () => {
    expect(linesAtStation(stations, "서울역")).toEqual([
      { ko: "1호선", en: "Line 1" },
      { ko: "4호선", en: "Line 4" },
      { ko: "경의선", en: "경의선" },
      { ko: "공항철도", en: "공항철도" },
    ]);
  });

  it("역 이름은 정규화해서 비교한다", () => {
    expect(linesAtStation(stations, "동대문역사문화공원(DDP)").map((t) => t.ko)).toEqual(["2호선", "4호선", "5호선"]);
  });

  it("없는 역은 빈 목록이다", () => {
    expect(linesAtStation(stations, "어딘가")).toEqual([]);
  });

  it("같은 노선 행이 둘이어도 한 번만 넣는다", () => {
    const rows = [
      { cd: "T-5-1", name: "청구", nameEn: "Cheonggu", lineNum: "05호선" },
      { cd: "T-5-2", name: "청구", nameEn: "Cheonggu", lineNum: "05호선" },
    ];
    expect(linesAtStation(rows, "청구")).toEqual([{ ko: "5호선", en: "Line 5" }]);
  });
});

describe("stationEnMap", () => {
  it("정규화한 역 이름으로 영어 이름을 찾는다", () => {
    const map = stationEnMap(parseStationList(fixture("stations"))!);
    expect(map[normalizeName("올림픽공원")]).toBe("Olympic Park");
  });

  it("영어 이름이 빈 행은 넣지 않는다", () => {
    const map = stationEnMap([{ cd: "T-1", name: "어딘가", nameEn: "", lineNum: "05호선" }]);
    expect(map).toEqual({});
  });
});

describe("weekTagFor", () => {
  it("한국 날짜의 요일로 정한다", () => {
    expect(weekTagFor("2026-12-12T15:00:00+09:00")).toBe("2");
    expect(weekTagFor("2026-12-13T00:30:00+09:00")).toBe("3");
    expect(weekTagFor("2026-12-11T23:59:59+09:00")).toBe("1");
    expect(weekTagFor("2026-12-12T16:00:00Z")).toBe("3");
  });
});
