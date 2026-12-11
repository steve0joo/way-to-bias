import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchArrivals, fetchStationList, fetchTimetable, SeoulDataError } from "./client";

const SECRET = "secret-key";

const TIMETABLE_BODY = {
  SearchSTNTimeTableByIDService: {
    list_total_count: 1,
    RESULT: { CODE: "INFO-000", MESSAGE: "정상 처리되었습니다" },
    row: [
      {
        LINE_NUM: "01호선",
        STATION_CD: "0151",
        STATION_NM: "시청",
        TRAIN_NO: "K802",
        ARRIVETIME: "05:22:30",
        LEFTTIME: "05:23:00",
        SUBWAYENAME: "동두천",
        WEEK_TAG: "1",
        INOUT_TAG: "1",
        EXPRESS_YN: "G",
      },
    ],
  },
};

const NO_DATA_BODY = { RESULT: { CODE: "INFO-200", MESSAGE: "해당하는 데이터가 없습니다." } };

function respond(body: unknown, status = 200) {
  return vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body), { status }));
}

function hang() {
  return vi.fn<typeof fetch>(
    (_input, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")));
      }),
  );
}

afterEach(() => {
  vi.useRealTimers();
});

describe("요청 주소", () => {
  it("fetchTimetable은 역 코드·요일·방향을 경로에 넣어 1~1000행을 부른다", async () => {
    const fetchMock = respond(TIMETABLE_BODY);
    await fetchTimetable("0151", "1", "2", { key: "k", fetch: fetchMock });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toBe(
      "http://openapi.seoul.go.kr:8088/k/json/SearchSTNTimeTableByIDService/1/1000/0151/1/2/",
    );
  });

  it("fetchStationList는 노선별 역 정보 1~1000행을 부른다", async () => {
    const fetchMock = respond({});
    await fetchStationList({ key: "k", fetch: fetchMock });

    expect(String(fetchMock.mock.calls[0][0])).toBe(
      "http://openapi.seoul.go.kr:8088/k/json/SearchSTNBySubwayLineInfo/1/1000/",
    );
  });

  it("fetchArrivals는 실시간 호스트에 인코딩한 역 이름으로 0~20행을 부른다", async () => {
    const fetchMock = respond({});
    await fetchArrivals("서울", { key: "k", fetch: fetchMock });

    const url = new URL(String(fetchMock.mock.calls[0][0]));
    expect(url.host).toBe("swopenapi.seoul.go.kr");
    expect(url.pathname).toBe(`/api/subway/k/json/realtimeStationArrival/0/20/${encodeURIComponent("서울")}`);
  });

  it("요청에 signal을 넘긴다", async () => {
    const fetchMock = respond({});
    await fetchStationList({ key: "k", fetch: fetchMock });
    expect(fetchMock.mock.calls[0][1]?.signal).toBeInstanceOf(AbortSignal);
  });
});

describe("성공 응답", () => {
  it("200 JSON 본문을 그대로 돌려준다", async () => {
    const raw = await fetchTimetable("0151", "1", "1", { key: "k", fetch: respond(TIMETABLE_BODY) });
    expect(raw).toEqual(TIMETABLE_BODY);
  });

  it("INFO-200 본문도 오류가 아니라 그대로 돌려준다", async () => {
    const raw = await fetchTimetable("9999", "3", "1", { key: "k", fetch: respond(NO_DATA_BODY) });
    expect(raw).toEqual(NO_DATA_BODY);
  });
});

describe("오류 변환", () => {
  it("HTTP 500은 UPSTREAM_ERROR", async () => {
    const call = fetchStationList({ key: "k", fetch: respond({ message: "down" }, 500) });
    await expect(call).rejects.toMatchObject({ name: "SeoulDataError", code: "UPSTREAM_ERROR" });
  });

  it("fetch가 거절하면 UPSTREAM_ERROR", async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => {
      throw new TypeError("fetch failed");
    });
    const call = fetchArrivals("서울", { key: "k", fetch: fetchMock });
    await expect(call).rejects.toMatchObject({ code: "UPSTREAM_ERROR" });
  });

  it("200인데 본문이 JSON이 아니면 UPSTREAM_ERROR", async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => new Response("<html>error</html>", { status: 200 }));
    const call = fetchTimetable("0151", "1", "1", { key: "k", fetch: fetchMock });
    await expect(call).rejects.toMatchObject({ code: "UPSTREAM_ERROR" });
  });

  it("3초 안에 응답이 없으면 요청을 끊고 UPSTREAM_TIMEOUT", async () => {
    vi.useFakeTimers();
    const fetchMock = hang();
    const settled = vi.fn();
    const call = fetchTimetable("0151", "1", "1", { key: "k", fetch: fetchMock });
    call.then(settled, settled);

    await vi.advanceTimersByTimeAsync(2999);
    expect(settled).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    await expect(call).rejects.toMatchObject({ name: "SeoulDataError", code: "UPSTREAM_TIMEOUT" });
    expect(fetchMock.mock.calls[0][1]?.signal?.aborted).toBe(true);
  });
});

describe("오류 문장에 인증키와 주소가 없다", () => {
  async function errorsWithSecret(): Promise<SeoulDataError[]> {
    const options = (fetchImpl: typeof fetch) => ({ key: SECRET, fetch: fetchImpl });
    const errors: unknown[] = [];
    errors.push(await fetchTimetable("0151", "1", "1", options(respond({ key: SECRET }, 500))).catch((e) => e));
    errors.push(
      await fetchStationList(
        options(
          vi.fn<typeof fetch>(async (input) => {
            throw new TypeError(`fetch failed ${String(input)}`);
          }),
        ),
      ).catch((e) => e),
    );
    errors.push(
      await fetchArrivals(
        "서울",
        options(vi.fn<typeof fetch>(async () => new Response(`not json ${SECRET}`, { status: 200 }))),
      ).catch((e) => e),
    );
    vi.useFakeTimers();
    const timeout = fetchStationList(options(hang())).catch((e) => e);
    await vi.advanceTimersByTimeAsync(3000);
    errors.push(await timeout);
    return errors as SeoulDataError[];
  }

  it("모든 오류의 message에 키 값, 요청 주소가 없다", async () => {
    const errors = await errorsWithSecret();
    expect(errors).toHaveLength(4);
    for (const err of errors) {
      expect(err).toBeInstanceOf(SeoulDataError);
      expect(err.message).not.toContain(SECRET);
      expect(err.message).not.toContain("openapi.seoul.go.kr");
      expect(err.message).not.toContain("swopenapi.seoul.go.kr");
      expect(String(err.stack ?? "")).not.toContain(SECRET);
    }
  });
});
