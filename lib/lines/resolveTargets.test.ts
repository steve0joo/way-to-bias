import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import type { InoutTag, WeekTag } from "./client";
import { createTargetResolver, type RideQuery, type SeoulDeps } from "./resolveTargets";

function fixture(name: string): unknown {
  return JSON.parse(readFileSync(join(process.cwd(), "tests/fixtures/seoul", `${name}.json`), "utf8"));
}

const TIMETABLES: Record<string, string> = {
  "T-5-533|1": "timetable.gwanghwamun.1",
  "T-5-533|2": "timetable.gwanghwamun.2",
  "T-5-548|1": "timetable.olympicpark.1",
  "T-5-548|2": "timetable.olympicpark.2",
};

function fakeDeps(overrides: Partial<SeoulDeps> = {}) {
  const fetchStationList = vi.fn(async () => fixture("stations"));
  const fetchTimetable = vi.fn(async (stationCd: string, _weekTag: WeekTag, inoutTag: InoutTag) => {
    const name = TIMETABLES[`${stationCd}|${inoutTag}`];
    return name ? fixture(name) : fixture("timetable.nodata");
  });
  return { fetchStationList, fetchTimetable, ...overrides };
}

const RIDE: RideQuery = { lineName: "5호선", from: "광화문", to: "올림픽공원", next: "종로3가", expressOnly: false };
const WEEKDAY = "2026-12-10T15:00:00+09:00";
const SATURDAY = "2026-12-12T15:00:00+09:00";

const kos = (list: { ko: string }[]) => list.map((t) => t.ko);

describe("createTargetResolver", () => {
  it("deps가 null이면 노선 데이터로 계산한다", async () => {
    const result = await createTargetResolver(null)(RIDE, WEEKDAY);
    expect(result.source).toBe("line-data");
    expect(kos(result.branch.follow)).toEqual(["마천"]);
    expect(result.branch.evidenceEn.startsWith("Seoul Open Data")).toBe(false);
  });

  it("시간표에서 광화문→올림픽공원 기준을 찾는다", async () => {
    const result = await createTargetResolver(fakeDeps())(RIDE, WEEKDAY);
    expect(result.source).toBe("timetable");
    expect(kos(result.branch.follow)).toEqual(["마천"]);
    expect(kos(result.branch.avoid)).toEqual(expect.arrayContaining(["하남검단산", "방화"]));
    expect(kos(result.platform.follow)).toContain("종로3가");
    expect(kos(result.platform.avoid)).toEqual(expect.arrayContaining(["방화", "서대문"]));
    expect(kos(result.branch.avoid)).not.toContain("서대문");
    expect(new Set(kos(result.platform.avoid)).size).toBe(result.platform.avoid.length);
    expect(result.branch.evidenceEn.startsWith("Seoul Open Data")).toBe(true);
    expect(result.branch.line?.id).toBe("5");
    expect(result.branch.dataGaps).toEqual([]);
  });

  it("토요일이면 모든 시간표 호출의 weekTag가 2다", async () => {
    const deps = fakeDeps();
    await createTargetResolver(deps)(RIDE, SATURDAY);
    expect(deps.fetchTimetable).toHaveBeenCalledTimes(4);
    for (const call of deps.fetchTimetable.mock.calls) expect(call[1]).toBe("2");
  });

  it("역 목록 1번, 시간표 4번 부르고 같은 구간을 다시 물으면 더 부르지 않는다", async () => {
    const deps = fakeDeps();
    const resolve = createTargetResolver(deps);
    await resolve(RIDE, WEEKDAY);
    expect(deps.fetchStationList).toHaveBeenCalledTimes(1);
    expect(deps.fetchTimetable).toHaveBeenCalledTimes(4);
    const again = await resolve(RIDE, WEEKDAY);
    expect(again.source).toBe("timetable");
    expect(deps.fetchStationList).toHaveBeenCalledTimes(1);
    expect(deps.fetchTimetable).toHaveBeenCalledTimes(4);
  });

  it("같은 구간을 동시에 물어도 호출은 한 번씩이다", async () => {
    const deps = fakeDeps();
    const resolve = createTargetResolver(deps);
    await Promise.all([resolve(RIDE, WEEKDAY), resolve(RIDE, WEEKDAY)]);
    expect(deps.fetchStationList).toHaveBeenCalledTimes(1);
    expect(deps.fetchTimetable).toHaveBeenCalledTimes(4);
  });

  it("역 목록 호출이 실패하면 노선 데이터로 가고, 다음 호출에서 다시 시도한다", async () => {
    const deps = fakeDeps();
    deps.fetchStationList.mockRejectedValueOnce(new Error("down"));
    const resolve = createTargetResolver(deps);
    const first = await resolve(RIDE, WEEKDAY);
    expect(first.source).toBe("line-data");
    const second = await resolve(RIDE, WEEKDAY);
    expect(second.source).toBe("timetable");
    expect(deps.fetchStationList).toHaveBeenCalledTimes(2);
  });

  it("시간표 호출 하나가 실패하면 노선 데이터로 간다", async () => {
    const deps = fakeDeps();
    deps.fetchTimetable.mockRejectedValueOnce(new Error("timeout"));
    const result = await createTargetResolver(deps)(RIDE, WEEKDAY);
    expect(result.source).toBe("line-data");
    expect(kos(result.branch.follow)).toEqual(["마천"]);
  });

  it("역 목록이 해석되지 않으면 노선 데이터로 간다", async () => {
    const deps = fakeDeps({ fetchStationList: vi.fn(async () => ({ broken: true })) });
    const result = await createTargetResolver(deps)(RIDE, WEEKDAY);
    expect(result.source).toBe("line-data");
  });

  it("역 코드가 없는 노선은 시간표를 부르지 않고 노선 데이터의 dataGaps를 그대로 준다", async () => {
    const deps = fakeDeps();
    const result = await createTargetResolver(deps)(
      { lineName: "신분당선", from: "강남", to: "양재", next: "양재", expressOnly: false },
      WEEKDAY,
    );
    expect(deps.fetchTimetable).not.toHaveBeenCalled();
    expect(result.source).toBe("line-data");
    expect(result.branch.dataGaps).toContain("trainDestination");
  });

  it("내리는 역 시간표가 INFO-200이면 노선 데이터로 간다", async () => {
    const deps = fakeDeps();
    deps.fetchTimetable.mockImplementation(async (stationCd: string, _w: WeekTag, inoutTag: InoutTag) =>
      stationCd === "T-5-548" ? fixture("timetable.nodata") : fixture(TIMETABLES[`${stationCd}|${inoutTag}`]),
    );
    const result = await createTargetResolver(deps)(RIDE, WEEKDAY);
    expect(result.source).toBe("line-data");
  });

  it("행선지 영어 이름은 역 목록의 STATION_NM_ENG를 쓴다", async () => {
    const stations = fixture("stations") as { SearchSTNBySubwayLineInfo: { row: Record<string, string>[] } };
    for (const row of stations.SearchSTNBySubwayLineInfo.row) {
      if (row.STATION_NM === "마천") row.STATION_NM_ENG = "Macheon Open";
    }
    const deps = fakeDeps({ fetchStationList: vi.fn(async () => stations) });
    const result = await createTargetResolver(deps)(RIDE, WEEKDAY);
    expect(result.branch.follow[0]).toEqual({ ko: "마천", en: "Macheon Open" });
  });

  it("어떤 실패에도 reject하지 않는다", async () => {
    const deps = fakeDeps({
      fetchStationList: vi.fn(async () => {
        throw new Error("boom");
      }),
      fetchTimetable: vi.fn(async () => {
        throw new Error("boom");
      }),
    });
    await expect(createTargetResolver(deps)(RIDE, WEEKDAY)).resolves.toMatchObject({ source: "line-data" });
  });
});

describe("타는 역에 서는 노선", () => {
  const CHEONGGU: RideQuery = { lineName: "5호선", from: "청구", to: "올림픽공원", next: "신금호", expressOnly: false };

  it("역 정보와 시간표가 있으면 타는 역의 노선을 싣는다", async () => {
    const result = await createTargetResolver(fakeDeps())(RIDE, WEEKDAY);
    expect(result.source).toBe("timetable");
    expect(result.linesAtBoarding).toEqual([{ ko: "5호선", en: "Line 5" }]);
  });

  it("시간표를 찾지 못해 노선 데이터로 계산해도 역 정보가 있으면 싣는다", async () => {
    const result = await createTargetResolver(fakeDeps())(CHEONGGU, WEEKDAY);
    expect(result.source).toBe("line-data");
    expect(result.linesAtBoarding).toEqual([
      { ko: "5호선", en: "Line 5" },
      { ko: "6호선", en: "Line 6" },
    ]);
  });

  it("시간표 호출이 실패해도 역 정보가 있으면 싣는다", async () => {
    const deps = fakeDeps();
    deps.fetchTimetable.mockRejectedValueOnce(new Error("timeout"));
    const result = await createTargetResolver(deps)(RIDE, WEEKDAY);
    expect(result.source).toBe("line-data");
    expect(result.linesAtBoarding).toEqual([{ ko: "5호선", en: "Line 5" }]);
  });

  it("deps가 null이면 키가 없다", async () => {
    const result = await createTargetResolver(null)(RIDE, WEEKDAY);
    expect("linesAtBoarding" in result).toBe(false);
  });

  it("fetchStationList가 없으면 키가 없다", async () => {
    const { fetchTimetable } = fakeDeps();
    const result = await createTargetResolver({ fetchTimetable })(RIDE, WEEKDAY);
    expect("linesAtBoarding" in result).toBe(false);
  });

  it("역 정보 호출이 실패하면 키가 없고 노선 데이터로 간다", async () => {
    const deps = fakeDeps({
      fetchStationList: vi.fn(async () => {
        throw new Error("down");
      }),
    });
    const result = await createTargetResolver(deps)(RIDE, WEEKDAY);
    expect(result.source).toBe("line-data");
    expect("linesAtBoarding" in result).toBe(false);
  });

  it("역 정보에 타는 역의 행이 없으면 키가 없다", async () => {
    const result = await createTargetResolver(fakeDeps())({ ...RIDE, from: "어딘가" }, WEEKDAY);
    expect("linesAtBoarding" in result).toBe(false);
  });

  it("같은 resolver로 두 번 불러도 역 정보는 한 번 부른다", async () => {
    const deps = fakeDeps();
    const resolve = createTargetResolver(deps);
    await resolve(RIDE, WEEKDAY);
    const again = await resolve(CHEONGGU, WEEKDAY);
    expect(again.linesAtBoarding?.map((t) => t.ko)).toEqual(["5호선", "6호선"]);
    expect(deps.fetchStationList).toHaveBeenCalledTimes(1);
  });

  it("실시간 도착으로 방면을 확인해도 남는다", async () => {
    const fetchArrivals = vi.fn(async () => ({
      errorMessage: { status: 200, code: "INFO-000" },
      realtimeArrivalList: [{ subwayId: "1005", updnLine: "하행", trainLineNm: "마천행 - 종로3가방면" }],
    }));
    const result = await createTargetResolver(fakeDeps({ fetchArrivals }))(RIDE, WEEKDAY);
    expect(result.platform.evidenceEn).toContain("Live arrivals");
    expect(result.linesAtBoarding).toEqual([{ ko: "5호선", en: "Line 5" }]);
  });

  it("branch·platform·source는 역 정보를 싣기 전과 같다", async () => {
    const result = await createTargetResolver(fakeDeps())(CHEONGGU, WEEKDAY);
    const lineDataOnly = await createTargetResolver(null)(CHEONGGU, WEEKDAY);
    expect(result.branch).toEqual(lineDataOnly.branch);
    expect(result.platform).toEqual(lineDataOnly.platform);
  });
});

describe("실시간 도착으로 방면 확인", () => {
  function arrivalsRaw(trainLineNm: string) {
    return {
      errorMessage: { status: 200, code: "INFO-000", message: "정상 처리되었습니다.", total: 1 },
      realtimeArrivalList: [{ subwayId: "1005", updnLine: "하행", trainLineNm, statnNm: "광화문", bstatnNm: "하남검단산" }],
    };
  }

  it("다음 역 방면 열차가 있으면 platform 근거 문장에만 더하고 값은 바꾸지 않는다", async () => {
    const fetchArrivals = vi.fn(async () => arrivalsRaw("하남검단산행 - 종로3가방면"));
    const without = await createTargetResolver(fakeDeps())(RIDE, WEEKDAY);
    const result = await createTargetResolver(fakeDeps({ fetchArrivals }))(RIDE, WEEKDAY);

    expect(fetchArrivals).toHaveBeenCalledWith("광화문");
    expect(result.platform.evidenceEn).toContain("Live arrivals");
    expect(result.platform.evidenceEn.startsWith(without.platform.evidenceEn)).toBe(true);
    expect(result.platform.toward).toEqual(without.platform.toward);
    expect(result.platform.follow).toEqual(without.platform.follow);
    expect(result.platform.avoid).toEqual(without.platform.avoid);
    expect(result.branch).toEqual(without.branch);
  });

  it("반대 방향 열차의 방면을 platform.avoid에 더한다", async () => {
    const LINE2: RideQuery = { lineName: "2호선", from: "홍대입구", to: "신도림", next: "합정", expressOnly: false };
    const row = (updnLine: string, trainLineNm: string) => ({ subwayId: "1002", updnLine, trainLineNm });
    const fetchArrivals = vi.fn(async () => ({
      errorMessage: { status: 200, code: "INFO-000" },
      realtimeArrivalList: [
        row("내선", "성수행 - 합정방면"),
        row("외선", "성수행 - 신촌방면"),
        row("외선", "을지로입구행 - 신촌(지하)방면"),
        row("내선", "신도림행 - 당산방면 (급행)"),
        { subwayId: "1063", updnLine: "상행", trainLineNm: "문산행 - 가좌방면" },
      ],
    }));
    const without = await createTargetResolver(null)(LINE2, WEEKDAY);
    const result = await createTargetResolver({ fetchArrivals })(LINE2, WEEKDAY);

    expect(kos(without.platform.avoid)).toEqual([]);
    expect(kos(result.platform.avoid)).toEqual(["신촌"]);
    expect(result.platform.follow).toEqual(without.platform.follow);
    expect(result.branch).toEqual(without.branch);
  });

  it("2호선 순환 구간이면 타는 방향의 순환 이름을 loop에 넣는다", async () => {
    const stationRow = (cd: string, name: string) => ({ STATION_CD: cd, STATION_NM: name, STATION_NM_ENG: name, LINE_NUM: "02호선" });
    const train = (no: string, arrive: string, left: string, dest: string) => ({
      TRAIN_NO: no,
      ARRIVETIME: arrive,
      LEFTTIME: left,
      SUBWAYENAME: dest,
      EXPRESS_YN: "G",
    });
    const OK = { CODE: "INFO-000" };
    const table = (rows: unknown[]) => ({ SearchSTNTimeTableByIDService: { RESULT: OK, row: rows } });
    const tables: Record<string, unknown> = {
      "0202|1": table([train("2001", "10:00:00", "10:00:30", "성수")]),
      "0208|1": table([train("2001", "10:12:00", "10:12:30", "성수")]),
      "0202|2": table([train("2002", "10:20:00", "10:20:30", "성수")]),
      "0208|2": table([train("2002", "10:08:00", "10:08:30", "성수")]),
    };
    const deps = {
      fetchStationList: vi.fn(async () => ({
        SearchSTNBySubwayLineInfo: { RESULT: OK, row: [stationRow("0202", "을지로입구"), stationRow("0208", "왕십리")] },
      })),
      fetchTimetable: vi.fn(async (cd: string, _week: WeekTag, tag: InoutTag) => tables[`${cd}|${tag}`]),
    };
    const ride: RideQuery = { lineName: "2호선", from: "을지로입구", to: "왕십리", next: "을지로3가", expressOnly: false };
    const result = await createTargetResolver(deps)(ride, WEEKDAY);
    expect(result.source).toBe("timetable");
    expect(result.loop?.follow.ko).toBe("내선순환");
    expect(result.loop?.avoid.ko).toBe("외선순환");
    expect(kos(result.branch.follow)).toEqual([]);
    expect(kos(result.platform.follow)).toEqual(["을지로3가"]);
    expect(result.branch.evidenceEn).toBe(
      "Seoul Open Data timetable: 내선순환 Inner Circle Line trains run from 을지로입구 to 왕십리. " +
        "Trains in both directions can show 성수, so do not go by that name.",
    );
    expect(result.platform.evidenceEn).toBe(
      "Seoul Open Data timetable: 내선순환 Inner Circle Line trains leave 을지로입구 on this side.",
    );
  });

  it("순환 구간에서 반대 방향에 없는 종착역은 따라갈 이름에 남긴다", async () => {
    const OK = { CODE: "INFO-000" };
    const stationRow = (cd: string, name: string) => ({ STATION_CD: cd, STATION_NM: name, STATION_NM_ENG: name, LINE_NUM: "02호선" });
    const train = (no: string, arrive: string, left: string, dest: string) => ({
      TRAIN_NO: no,
      ARRIVETIME: arrive,
      LEFTTIME: left,
      SUBWAYENAME: dest,
      EXPRESS_YN: "G",
    });
    const table = (rows: unknown[]) => ({ SearchSTNTimeTableByIDService: { RESULT: OK, row: rows } });
    const tables: Record<string, unknown> = {
      "0202|1": table([train("2001", "10:00:00", "10:00:30", "성수"), train("2003", "10:05:00", "10:05:30", "삼성")]),
      "0208|1": table([train("2001", "10:12:00", "10:12:30", "성수"), train("2003", "10:17:00", "10:17:30", "삼성")]),
      "0202|2": table([train("2002", "10:20:00", "10:20:30", "성수")]),
      "0208|2": table([train("2002", "10:08:00", "10:08:30", "성수")]),
    };
    const deps = {
      fetchStationList: vi.fn(async () => ({
        SearchSTNBySubwayLineInfo: { RESULT: OK, row: [stationRow("0202", "을지로입구"), stationRow("0208", "왕십리")] },
      })),
      fetchTimetable: vi.fn(async (cd: string, _week: WeekTag, tag: InoutTag) => tables[`${cd}|${tag}`]),
    };
    const ride: RideQuery = { lineName: "2호선", from: "을지로입구", to: "왕십리", next: "을지로3가", expressOnly: false };
    const result = await createTargetResolver(deps)(ride, WEEKDAY);
    expect(kos(result.branch.follow)).toEqual(["삼성"]);
  });

  it("순환 구간이 아니면 loop가 없다", async () => {
    const result = await createTargetResolver(fakeDeps())(RIDE, WEEKDAY);
    expect(result.loop).toBeUndefined();
  });

  it("다음 역 방면이 확인되지 않으면 반대 방향 방면도 더하지 않는다", async () => {
    const LINE2: RideQuery = { lineName: "2호선", from: "홍대입구", to: "신도림", next: "합정", expressOnly: false };
    const fetchArrivals = vi.fn(async () => ({
      errorMessage: { status: 200, code: "INFO-000" },
      realtimeArrivalList: [{ subwayId: "1002", updnLine: "외선", trainLineNm: "성수행 - 신촌방면" }],
    }));
    const result = await createTargetResolver({ fetchArrivals })(LINE2, WEEKDAY);
    expect(result.platform.avoid).toEqual([]);
  });

  it("근거 문장의 타는 역 이름은 역 정보의 영어 이름을 쓴다", async () => {
    const fetchArrivals = vi.fn(async () => ({
      errorMessage: { status: 200, code: "INFO-000" },
      realtimeArrivalList: [{ subwayId: "1002", updnLine: "내선", trainLineNm: "성수행 - 합정방면" }],
    }));
    const ride: RideQuery = { lineName: "2호선", from: "홍대입구", to: "신도림", next: "합정", expressOnly: false };
    const result = await createTargetResolver(fakeDeps({ fetchArrivals }))(ride, WEEKDAY);
    expect(result.platform.evidenceEn).toContain("Live arrivals at 홍대입구 Hongik Univ. show trains toward");
  });

  it("타는 역 이름에서 괄호 부기와 '역'을 떼고 부른다", async () => {
    const fetchArrivals = vi.fn(async () => arrivalsRaw("마천행 - 종로3가방면"));
    await createTargetResolver({ fetchArrivals })({ ...RIDE, from: "광화문역(세종문화회관)" }, WEEKDAY);
    expect(fetchArrivals).toHaveBeenCalledWith("광화문");
  });

  it("시간표 없이 실시간만 있으면 노선 데이터에 근거를 더한다", async () => {
    const fetchArrivals = vi.fn(async () => arrivalsRaw("마천행 - 종로3가방면"));
    const result = await createTargetResolver({ fetchArrivals })(RIDE, WEEKDAY);
    expect(result.source).toBe("line-data");
    expect(result.platform.evidenceEn).toContain("Live arrivals");
  });

  it.each([
    ["reject", async () => Promise.reject(new Error("boom"))],
    ["실패 모양", async () => ({ status: 500, code: "ERROR-336", message: "오류" })],
    ["맞는 행 없음", async () => arrivalsRaw("방화행 - 서대문방면")],
  ])("%s이면 fetchArrivals 없이 부른 것과 같다", async (_name, impl) => {
    const without = await createTargetResolver(fakeDeps())(RIDE, WEEKDAY);
    const result = await createTargetResolver(fakeDeps({ fetchArrivals: vi.fn(impl) }))(RIDE, WEEKDAY);
    expect(result.platform.evidenceEn).not.toContain("Live arrivals");
    expect(result).toEqual(without);
  });

  it("ride.next가 없으면 실시간 도착을 부르지 않는다", async () => {
    const fetchArrivals = vi.fn(async () => arrivalsRaw("마천행 - 종로3가방면"));
    await createTargetResolver(fakeDeps({ fetchArrivals }))({ ...RIDE, next: undefined }, WEEKDAY);
    expect(fetchArrivals).not.toHaveBeenCalled();
  });

  it("실시간 도착은 캐시하지 않는다", async () => {
    const fetchArrivals = vi.fn(async () => arrivalsRaw("마천행 - 종로3가방면"));
    const resolve = createTargetResolver(fakeDeps({ fetchArrivals }));
    await resolve(RIDE, WEEKDAY);
    await resolve(RIDE, WEEKDAY);
    expect(fetchArrivals).toHaveBeenCalledTimes(2);
  });
});
