import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  parseTransit,
  parseTransitRoutes,
  parseWalk,
  type ParsedBus,
  type ParsedRide,
  type ParsedTransfer,
} from "./parseKakao";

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

type RawStep = {
  properties: { type: string; stops?: { name: string }[]; vehicles?: { name: string; type?: string }[] };
  path: { points: number[][] };
};
type RawTransit = {
  status: string;
  routes: { properties: { type: string; totalDistance?: unknown; fare?: unknown }; steps: RawStep[] }[];
};

const gwanghwamun = () => fixture("transit.gwanghwamun-kspo.json") as RawTransit;

describe("parseTransitRoutes", () => {
  it("광화문→KSPO: 경로 15개를 카카오 순서와 유형 그대로", () => {
    const raw = gwanghwamun();
    const routes = parseTransitRoutes(raw)!;
    expect(routes).toHaveLength(15);
    const modeOf: Record<string, string> = { SUBWAY: "subway", BUS: "bus", BUS_AND_SUBWAY: "bus_and_subway" };
    expect(routes.map((r) => r.mode)).toEqual(raw.routes.map((r) => modeOf[r.properties.type]));
    expect(routes.slice(0, 3).map((r) => r.mode)).toEqual(["subway", "bus_and_subway", "subway"]);
    expect(routes[1].transfers).toBe(1);
    expect(routes[1].totalSec).toBeGreaterThan(0);
  });

  it("0번 경로는 parseTransit과 같은 구간", () => {
    const raw = gwanghwamun();
    const routes = parseTransitRoutes(raw)!;
    expect(routes[0].segments).toEqual(parseTransit(raw)!.segments);
    expect(routes[0].totalSec).toBe(parseTransit(raw)!.totalSec);
    expect(parseTransit(raw)!.fare).toEqual({ min: 1750, max: 1750 });
  });

  it("지하철과 버스 사이의 도보는 link_walk, 지하철 사이는 transfer", () => {
    const routes = parseTransitRoutes(gwanghwamun())!;
    expect(routes[1].segments.map((s) => s.kind)).toEqual(["ride", "link_walk", "bus"]);
    expect(routes[2].segments.map((s) => s.kind)).toEqual(["ride", "transfer", "ride"]);
    expect(routes[8].segments.map((s) => s.kind)).toEqual(["bus", "link_walk", "ride", "transfer", "ride"]);
    expect(routes[5].segments.map((s) => s.kind)).toEqual(["bus", "link_walk", "bus"]);
    const link = routes[1].segments[1];
    expect(link.kind === "link_walk" && link.points.length > 0).toBe(true);
    expect(link.distanceM).toBeGreaterThanOrEqual(0);
  });

  it("버스 두 구간이 붙어 오면 사이에 아무것도 넣지 않는다", () => {
    const routes = parseTransitRoutes(gwanghwamun())!;
    expect(routes[10].segments.map((s) => s.kind)).toEqual(["bus", "bus"]);
  });

  it("버스 한 번: 버스·정류장·좌표", () => {
    const raw = gwanghwamun();
    const step = raw.routes[14].steps[0];
    const bus = parseTransitRoutes(raw)![14].segments[0] as ParsedBus;
    expect(parseTransitRoutes(raw)![14].segments).toHaveLength(1);
    expect(bus.kind).toBe("bus");
    expect(bus.buses[0]).toEqual({ name: step.properties.vehicles![0].name, type: step.properties.vehicles![0].type });
    expect(bus.stops[0]).toBe(step.properties.stops![0].name);
    expect(bus.stops.at(-1)).toBe(step.properties.stops!.at(-1)!.name);
    expect(bus.stops).toHaveLength(step.properties.stops!.length);
    const [lng, lat] = step.path.points[0];
    expect(bus.points[0]).toEqual({ lat, lng });
    expect(bus.distanceM).toBeGreaterThan(0);
    expect(bus.durationSec).toBeGreaterThan(0);
  });

  it("한 단계에 묶인 버스는 카카오 순서 그대로", () => {
    const raw = gwanghwamun();
    const vehicles = raw.routes[6].steps[2].properties.vehicles!;
    expect(vehicles.length).toBe(3);
    const bus = parseTransitRoutes(raw)![6].segments[2] as ParsedBus;
    expect(bus.buses).toEqual(vehicles.map((v) => ({ name: v.name, type: v.type })));
  });

  it("vehicles[].type이 없으면 BusRef에 type 키가 없다", () => {
    const raw = gwanghwamun();
    raw.routes[14].steps[0].properties.vehicles = [{ name: "N31" }, { name: "100", type: "간선" }];
    const bus = parseTransitRoutes(raw)![14].segments[0] as ParsedBus;
    expect(bus.buses).toEqual([{ name: "N31" }, { name: "100", type: "간선" }]);
    expect("type" in bus.buses[0]).toBe(false);
  });

  it("읽을 수 없는 버스 단계가 있는 경로만 뺀다", () => {
    const raw = gwanghwamun();
    raw.routes[14].steps[0].properties.vehicles = [];
    const routes = parseTransitRoutes(raw)!;
    expect(routes).toHaveLength(14);
    expect(routes.map((r) => r.mode)).toEqual(
      raw.routes.slice(0, 14).map((r) => ({ SUBWAY: "subway", BUS: "bus", BUS_AND_SUBWAY: "bus_and_subway" })[r.properties.type]),
    );

    const short = gwanghwamun();
    short.routes[10].steps[0].properties.stops = [{ name: "하나" }];
    expect(parseTransitRoutes(short)).toHaveLength(14);
  });

  it("모르는 경로 유형은 뺀다", () => {
    const raw = gwanghwamun();
    raw.routes[0].properties.type = "TRAIN";
    expect(parseTransitRoutes(raw)).toHaveLength(14);
  });

  it("경로 맨 앞·맨 뒤의 도보는 버린다", () => {
    const raw = gwanghwamun();
    const walk = raw.routes[1].steps[1];
    raw.routes[14].steps = [walk, ...raw.routes[14].steps, walk];
    expect(parseTransitRoutes(raw)![14].segments.map((s) => s.kind)).toEqual(["bus"]);
  });

  it("남은 경로가 없거나 모양이 다르면 null", () => {
    expect(parseTransitRoutes({ status: "NO_RESULTS" })).toBeNull();
    expect(parseTransitRoutes(null)).toBeNull();
    expect(parseTransitRoutes({ status: "OK", routes: [] })).toBeNull();
    expect(parseTransitRoutes({ status: "OK" })).toBeNull();
    const raw = gwanghwamun();
    expect(parseTransitRoutes({ ...raw, routes: [raw.routes[14]].map((r) => ({ ...r, steps: [{}] })) })).toBeNull();
  });

  it("다른 픽스처도 모든 경로를 읽는다", () => {
    const gocheok = fixture("transit.hongdae-gocheok.json") as RawTransit;
    const kspo = fixture("transit.hongdae-kspo.json") as RawTransit;
    expect(parseTransitRoutes(gocheok)).toHaveLength(gocheok.routes.length);
    expect(parseTransitRoutes(kspo)).toHaveLength(kspo.routes.length);
    const many = parseTransitRoutes(gocheok)![1].segments[2] as ParsedBus;
    expect(many.buses).toHaveLength(15);
    expect(parseTransitRoutes(gocheok)![6].segments.map((s) => s.kind)).toEqual([
      "ride", "transfer", "ride", "link_walk", "bus",
    ]);
  });

  it("index는 카카오 순서, totalDistanceM은 totalDistance", () => {
    const routes = parseTransitRoutes(gwanghwamun())!;
    expect(routes.map((r) => r.index)).toEqual([...Array(15).keys()]);
    expect(routes[0].totalDistanceM).toBe(19880);
  });

  it("가운데 경로가 빠져도 뒤 경로의 index는 원래 위치", () => {
    const raw = gwanghwamun();
    raw.routes[7].properties.type = "TRAIN";
    const routes = parseTransitRoutes(raw)!;
    expect(routes).toHaveLength(14);
    expect(routes[7].index).toBe(8);
    expect(routes.at(-1)!.index).toBe(14);
  });

  it("요금이 값 하나면 min과 max가 같다", () => {
    const routes = parseTransitRoutes(gwanghwamun())!;
    expect(routes[0].fare).toEqual({ min: 1750, max: 1750 });
    expect(routes[5].fare).toEqual({ min: 1700, max: 1700 });
  });

  it("묶인 버스의 요금이 다르면 범위 그대로", () => {
    expect(parseTransitRoutes(gwanghwamun())![13].fare).toEqual({ min: 1750, max: 1850 });
    const gocheok = parseTransitRoutes(fixture("transit.hongdae-gocheok.json"))!;
    expect(gocheok[0].fare).toEqual({ min: 1550, max: 1550 });
    expect(gocheok[1].fare).toEqual({ min: 1550, max: 2650 });
  });

  it("요금이 없거나 읽을 수 없어도 경로는 남고 fare만 비운다", () => {
    const raw = gwanghwamun();
    delete raw.routes[0].properties.fare;
    raw.routes[1].properties.fare = { value: "1750" };
    raw.routes[2].properties.fare = { min: 1750 };
    raw.routes[3].properties.fare = 1750;
    const routes = parseTransitRoutes(raw)!;
    expect(routes).toHaveLength(15);
    for (const i of [0, 1, 2, 3]) expect(routes[i]).not.toHaveProperty("fare");
    expect(routes[4].fare).toEqual({ min: 1750, max: 1750 });
  });

  it("totalDistance가 숫자가 아닌 경로는 뺀다", () => {
    const raw = gwanghwamun();
    delete raw.routes[3].properties.totalDistance;
    raw.routes[4].properties.totalDistance = "25804";
    const routes = parseTransitRoutes(raw)!;
    expect(routes).toHaveLength(13);
    expect(routes.map((r) => r.index)).not.toContain(3);
    expect(routes.map((r) => r.index)).not.toContain(4);
  });
});
