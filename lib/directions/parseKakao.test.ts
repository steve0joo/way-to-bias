import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseTransit, parseWalk, type ParsedRide, type ParsedTransfer } from "./parseKakao";

function fixture(name: string): unknown {
  return JSON.parse(readFileSync(join(process.cwd(), "tests/fixtures/kakao", name), "utf8"));
}

const rides = (segments: (ParsedRide | ParsedTransfer)[]) =>
  segments.filter((s): s is ParsedRide => s.kind === "ride");

describe("parseTransit", () => {
  it("광화문→KSPO: 5호선 직통 한 구간", () => {
    const parsed = parseTransit(fixture("transit.gwanghwamun-kspo.json"));
    expect(parsed).not.toBeNull();
    const { segments, transfers, totalSec } = parsed!;
    expect(transfers).toBe(0);
    expect(totalSec).toBeGreaterThan(0);
    expect(segments.map((s) => s.kind)).toEqual(["ride"]);
    const ride = segments[0] as ParsedRide;
    expect(ride.lineName).toBe("5호선");
    expect(ride.trainTypes).toEqual(["일반"]);
    expect(ride.stops).toHaveLength(18);
    expect(ride.stops[0]).toBe("광화문");
    expect(ride.stops[1]).toBe("종로3가");
    expect(ride.stops.at(-1)).toBe("올림픽공원");
    expect(ride.points).toHaveLength(564);
    expect(Math.floor(ride.points[0].lat)).toBe(37);
    expect(ride.points[0].lng).toBeGreaterThanOrEqual(126);
    expect(ride.points[0].lng).toBeLessThan(128);
    expect(ride.distanceM).toBeGreaterThan(0);
    expect(ride.durationSec).toBeGreaterThan(0);
  });

  it("홍대→고척: 2호선 → 신도림 환승 → 1호선", () => {
    const parsed = parseTransit(fixture("transit.hongdae-gocheok.json"))!;
    expect(parsed.transfers).toBe(1);
    expect(parsed.segments.map((s) => s.kind)).toEqual(["ride", "transfer", "ride"]);
    expect(rides(parsed.segments).map((r) => r.lineName)).toEqual(["2호선", "1호선"]);
    const transfer = parsed.segments[1] as ParsedTransfer;
    expect(transfer.station).toBe("신도림");
    expect(transfer.points.length).toBeGreaterThan(0);
    const line1 = rides(parsed.segments)[1];
    expect(line1.stops).toEqual(["신도림", "구로", "구일"]);
    expect(line1.trainTypes).toEqual(["일반", "급행"]);
  });

  it("홍대→KSPO: 9호선 급행만 오는 구간", () => {
    const parsed = parseTransit(fixture("transit.hongdae-kspo.json"))!;
    const line9 = rides(parsed.segments)[1];
    expect(line9.lineName).toBe("9호선");
    expect(line9.trainTypes).toEqual(["급행"]);
    expect(line9.stops).toHaveLength(11);
    expect(line9.stops[0]).toBe("당산");
    expect(line9.stops[1]).toBe("여의도");
    expect(line9.stops.at(-1)).toBe("올림픽공원");
  });

  it("좌표는 [경도, 위도]를 { lat, lng }로 바꾼다", () => {
    const raw = fixture("transit.gwanghwamun-kspo.json") as {
      routes: { steps: { path: { points: number[][] } }[] }[];
    };
    const [lng, lat] = raw.routes[0].steps[0].path.points[0];
    const ride = parseTransit(raw)!.segments[0] as ParsedRide;
    expect(ride.points[0]).toEqual({ lat, lng });
  });

  it("버스가 낀 경로만 있으면 null", () => {
    const raw = fixture("transit.gwanghwamun-kspo.json") as {
      routes: { steps: { properties: { type: string } }[] }[];
    };
    const busOnly = {
      ...raw,
      routes: raw.routes.filter((r) => r.steps.some((s) => s.properties.type === "BUS")),
    };
    expect(busOnly.routes.length).toBeGreaterThan(0);
    expect(parseTransit(busOnly)).toBeNull();
  });

  it("SUBWAY 경로를 BUS_AND_SUBWAY 경로보다 먼저 고른다", () => {
    const raw = fixture("transit.gwanghwamun-kspo.json") as {
      routes: { properties: { type: string }; steps: unknown[] }[];
    };
    const subway = raw.routes[0];
    const busFreeMixed = { ...raw.routes[0], properties: { ...subway.properties, type: "BUS_AND_SUBWAY", transfers: 9 } };
    const parsed = parseTransit({ ...raw, routes: [busFreeMixed, subway] })!;
    expect(parsed.transfers).toBe(0);
  });

  it("응답 모양이 다르면 null", () => {
    expect(parseTransit({ status: "NO_RESULTS", routes: [] })).toBeNull();
    expect(parseTransit({})).toBeNull();
    expect(parseTransit(null)).toBeNull();
    expect(parseTransit("x")).toBeNull();
    expect(
      parseTransit({ status: "OK", routes: [{ properties: { type: "SUBWAY" }, steps: [{}] }] }),
    ).toBeNull();
  });

  it("status가 OK가 아니면 null", () => {
    const raw = fixture("transit.gwanghwamun-kspo.json") as object;
    expect(parseTransit({ ...raw, status: "ERROR" })).toBeNull();
  });
});

describe("parseWalk", () => {
  it("출발 도보: 2번 출구, 236m", () => {
    const walk = parseWalk(fixture("walk.origin.gwanghwamun-kspo.json"))!;
    expect(walk.exitNo).toBe("2");
    expect(walk.distanceM).toBe(236);
    expect(walk.durationSec).toBe(250);
    expect(walk.guidance.at(-1)).toBe("광화문역 2번 출구로 진입하여 역사 내 이동");
    expect(walk.points.length).toBeGreaterThan(2);
    expect(Math.floor(walk.points[0].lat)).toBe(37);
  });

  it("도착 도보: 4번 출구", () => {
    const walk = parseWalk(fixture("walk.arrival.gwanghwamun-kspo.json"))!;
    expect(walk.exitNo).toBe("4");
    expect(walk.guidance[0]).toBe("올림픽공원역 4번 출구까지 역사 내 이동");
  });

  it("출구 번호 없는 안내문이면 exitNo null", () => {
    const walk = parseWalk(fixture("walk.exit3.kspo.json"))!;
    expect(walk.exitNo).toBeNull();
    expect(walk.points.length).toBeGreaterThanOrEqual(2);
  });

  it("status가 OK가 아니거나 모양이 다르면 null", () => {
    expect(parseWalk({ status: "ROUTE_RESULT_NOT_FOUND" })).toBeNull();
    expect(parseWalk({})).toBeNull();
    expect(parseWalk(null)).toBeNull();
    expect(parseWalk({ status: "OK", route: { legs: [] } })).toBeNull();
  });
});
