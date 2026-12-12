import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import venueMock from "@/mocks/venue.kspo-dome.json";
import type { LatLng, Origin, Route, Venue } from "@/types/contracts";
import { KakaoError } from "./client";
import { createTargetResolver, type RideQuery, type RideTargets } from "@/lib/lines/resolveTargets";
import { getRoute, RouteNotFoundError, type RouteDeps } from "./getRoute";

type Json = Record<string, unknown>;

function fixture(name: string): Json {
  return JSON.parse(readFileSync(join(process.cwd(), "tests/fixtures/kakao", `${name}.json`), "utf8"));
}

const venue = venueMock as Venue;
const NOW = "2026-12-12T10:00:00+09:00";
const FAR: Origin = { label: "Gwanghwamun Square", location: { lat: 37.5726, lng: 126.9769 }, source: "preset" };
const NEAR: Origin = { label: "Near KSPO", location: { lat: 37.5165, lng: 127.1305 }, source: "search" };

const TEN_KINDS = [
  "walk", "station_entrance", "transit_card", "fare_gate", "platform_direction",
  "board", "ride", "exit", "walk", "arrive",
];

function renamed(raw: Json, from: string, to: string): Json {
  return JSON.parse(JSON.stringify(raw).replaceAll(`"${from}(`, `"${to}(`));
}

const sameLatLng = (a: LatLng, b: LatLng) => a.lat === b.lat && a.lng === b.lng;

type Overrides = {
  transitKo?: () => Promise<unknown>;
  transitEn?: () => Promise<unknown>;
  walkOnly?: () => Promise<unknown>;
  originWalk?: () => Promise<unknown>;
  arrivalWalk?: () => Promise<unknown>;
};

function makeDeps(origin: Origin, o: Overrides = {}) {
  const transitKo = fixture("transit.gwanghwamun-kspo");
  const fetchTransit = vi.fn((_from: LatLng, _to: LatLng, lang?: "en") =>
    lang === "en"
      ? (o.transitEn ?? (() => Promise.resolve(renamed(transitKo, "광화문", "Gwanghwamun-EN"))))()
      : (o.transitKo ?? (() => Promise.resolve(transitKo)))(),
  );
  const fetchWalk = vi.fn((from: LatLng, to: LatLng) => {
    if (sameLatLng(from, origin.location) && sameLatLng(to, venue.location)) {
      return (o.walkOnly ?? (() => Promise.resolve(fixture("walk.exit3.kspo"))))();
    }
    if (sameLatLng(to, venue.location)) {
      return (o.arrivalWalk ?? (() => Promise.resolve(fixture("walk.arrival.gwanghwamun-kspo"))))();
    }
    return (o.originWalk ?? (() => Promise.resolve(fixture("walk.origin.gwanghwamun-kspo"))))();
  });
  const deps: RouteDeps = { fetchTransit, fetchWalk };
  return { deps, fetchTransit, fetchWalk };
}

const kinds = (r: { steps: { kind: string }[] }) => r.steps.map((s) => s.kind);

describe("getRoute", () => {
  it("먼 출발지: 대중교통 2회(한 번은 en)로 10단계 기본 경로를 만든다", async () => {
    const { deps, fetchTransit, fetchWalk } = makeDeps(FAR);
    const route = await getRoute({ origin: FAR, venue, now: NOW }, deps);

    expect(kinds(route)).toEqual(TEN_KINDS);
    expect(route.provider.name).toBe("kakao");
    expect(route.createdAt).toBe(NOW);
    expect(fetchTransit).toHaveBeenCalledTimes(2);
    expect(fetchTransit.mock.calls.map((c) => c[2])).toEqual(expect.arrayContaining([undefined, "en"]));
    for (const call of fetchTransit.mock.calls) {
      expect(call[0]).toEqual(FAR.location);
      expect(call[1]).toEqual(venue.location);
    }
    expect(fetchWalk.mock.calls.length).toBeLessThanOrEqual(6);
  });

  it("영어 응답의 이름을 쓴다", async () => {
    const { deps } = makeDeps(FAR);
    const route = await getRoute({ origin: FAR, venue, now: NOW }, deps);
    expect(route.steps[0].station?.en).toBe("Gwanghwamun-EN");
  });

  it("영어 호출이 실패해도 경로가 나오고 이름은 노선 데이터 값", async () => {
    const { deps } = makeDeps(FAR, { transitEn: () => Promise.reject(new KakaoError("UPSTREAM_TIMEOUT", "t", true)) });
    const route = await getRoute({ origin: FAR, venue, now: NOW }, deps);
    expect(kinds(route)).toEqual(TEN_KINDS);
    expect(route.steps[0].station?.en).toBe("Gwanghwamun");
  });

  it("영어 응답의 경로 수가 다르면 버리고 노선 데이터 값", async () => {
    const en = renamed(fixture("transit.gwanghwamun-kspo"), "광화문", "Gwanghwamun-EN");
    en.routes = (en.routes as unknown[]).slice(1);
    const { deps } = makeDeps(FAR, { transitEn: () => Promise.resolve(en) });
    const route = await getRoute({ origin: FAR, venue, now: NOW }, deps);
    expect(kinds(route)).toEqual(TEN_KINDS);
    expect(route.steps[0].station?.en).toBe("Gwanghwamun");
  });

  it("출발 도보 호출이 실패하면 첫 walk의 dataGaps에 exitNo", async () => {
    const { deps } = makeDeps(FAR, { originWalk: () => Promise.reject(new Error("down")) });
    const route = await getRoute({ origin: FAR, venue, now: NOW }, deps);
    expect(kinds(route)).toEqual(TEN_KINDS);
    expect(route.steps[0].dataGaps).toContain("exitNo");
  });

  it("도착 도보 호출이 실패해도 경로가 나온다", async () => {
    const { deps } = makeDeps(FAR, { arrivalWalk: () => Promise.reject(new Error("down")) });
    const route = await getRoute({ origin: FAR, venue, now: NOW }, deps);
    expect(kinds(route)).toEqual(TEN_KINDS);
  });

  it("출발 도보는 첫 승차 구간의 첫 점으로, 도착 도보는 공연장 데이터의 출구 좌표에서 부른다", async () => {
    const { deps, fetchWalk } = makeDeps(FAR);
    await getRoute({ origin: FAR, venue, now: NOW }, deps);
    const transit = fixture("transit.gwanghwamun-kspo") as { routes: { steps: { properties: { type: string }; path: { points: number[][] } }[] }[] };
    const firstRide = transit.routes[0].steps.find((s) => s.properties.type === "SUBWAY")!;
    const [lng, lat] = firstRide.path.points[0];

    const calls = fetchWalk.mock.calls;
    const originCall = calls.find((c) => sameLatLng(c[0], FAR.location))!;
    expect(originCall[1]).toEqual({ lat, lng });
    const arrivalCall = calls.find((c) => sameLatLng(c[1], venue.location))!;
    expect(arrivalCall[0]).toEqual(venue.access[0].exitLocation);
  });

  it("공연장 데이터에 하차역이 없으면 마지막 승차 구간의 마지막 점에서 도착 도보를 부른다", async () => {
    const noAccess: Venue = { ...venue, access: [] };
    const { deps, fetchWalk } = makeDeps(FAR);
    await getRoute({ origin: FAR, venue: noAccess, now: NOW }, deps);
    const transit = fixture("transit.gwanghwamun-kspo") as { routes: { steps: { properties: { type: string }; path: { points: number[][] } }[] }[] };
    const rides = transit.routes[0].steps.filter((s) => s.properties.type === "SUBWAY");
    const [lng, lat] = rides.at(-1)!.path.points.at(-1)!;
    const arrivalCall = fetchWalk.mock.calls.find((c) => sameLatLng(c[1], venue.location))!;
    expect(arrivalCall[0]).toEqual({ lat, lng });
  });

  it("한국어 대중교통 호출의 KakaoError를 그대로 던진다", async () => {
    const err = new KakaoError("RATE_LIMITED", "Kakao rate limit reached", false);
    const { deps } = makeDeps(FAR, { transitKo: () => Promise.reject(err) });
    await expect(getRoute({ origin: FAR, venue, now: NOW }, deps)).rejects.toBe(err);
  });

  it("가까운 출발지 + 대중교통 NO_RESULTS + 도보 OK → walk, arrive", async () => {
    const { deps } = makeDeps(NEAR, { transitKo: () => Promise.resolve({ status: "NO_RESULTS" }) });
    const route = await getRoute({ origin: NEAR, venue, now: NOW }, deps);
    expect(kinds(route)).toEqual(["walk", "arrive"]);
    expect(route.provider.name).toBe("kakao");
  });

  it("가까운 출발지 + 도보가 대중교통보다 빠르면 walk, arrive", async () => {
    const { deps, fetchWalk } = makeDeps(NEAR);
    const route = await getRoute({ origin: NEAR, venue, now: NOW }, deps);
    expect(kinds(route)).toEqual(["walk", "arrive"]);
    expect(fetchWalk.mock.calls.length).toBeLessThanOrEqual(7);
  });

  it("가까운 출발지 + 도보가 대중교통보다 느리면 대중교통 10단계", async () => {
    const slow = fixture("walk.exit3.kspo");
    (slow.route as { properties: { totalTime: number } }).properties.totalTime = 99999;
    const { deps } = makeDeps(NEAR, { walkOnly: () => Promise.resolve(slow) });
    const route = await getRoute({ origin: NEAR, venue, now: NOW }, deps);
    expect(kinds(route)).toEqual(TEN_KINDS);
  });

  it("먼 출발지 + 대중교통 NO_RESULTS → RouteNotFoundError, 도보는 부르지 않는다", async () => {
    const { deps, fetchWalk } = makeDeps(FAR, { transitKo: () => Promise.resolve({ status: "NO_RESULTS" }) });
    await expect(getRoute({ origin: FAR, venue, now: NOW }, deps)).rejects.toBeInstanceOf(RouteNotFoundError);
    expect(fetchWalk).not.toHaveBeenCalled();
  });

  it("가까운 출발지 + 대중교통 NO_RESULTS + 도보 실패 → RouteNotFoundError", async () => {
    const { deps } = makeDeps(NEAR, {
      transitKo: () => Promise.resolve({ status: "NO_RESULTS" }),
      walkOnly: () => Promise.reject(new Error("down")),
    });
    await expect(getRoute({ origin: NEAR, venue, now: NOW }, deps)).rejects.toBeInstanceOf(RouteNotFoundError);
  });
  it("resolveTargets가 있으면 ride마다 한 번 부르고 결과를 쓴다", async () => {
    const { deps } = makeDeps(FAR);
    const resolveTargets = vi.fn(createTargetResolver(null));
    const custom = vi.fn(async (ride: RideQuery, now: string): Promise<RideTargets> => {
      const base = await resolveTargets(ride, now);
      const follow = [{ ko: "테스트행선지", en: "Test" }];
      return { ...base, branch: { ...base.branch, follow, evidenceEn: "Seoul Open Data timetable: test" }, source: "timetable" };
    });
    const route = await getRoute({ origin: FAR, venue, now: NOW }, { ...deps, resolveTargets: custom });

    const primaryQuery = { lineName: "5호선", from: "광화문", to: "올림픽공원", next: "종로3가", expressOnly: false };
    expect(custom.mock.calls.filter((c) => JSON.stringify(c[0]) === JSON.stringify(primaryQuery))).toHaveLength(1);
    expect(custom).toHaveBeenCalledWith(primaryQuery, NOW);
    const board = route.steps.find((s) => s.kind === "board")!;
    expect(board.trainDestination?.ko).toBe("테스트행선지");
    expect(board.signCheck?.evidenceEn).toBe("Seoul Open Data timetable: test");
  });

  it("급행만 온 구간은 expressOnly가 true", async () => {
    const { deps } = makeDeps(FAR, {
      transitKo: () => Promise.resolve(fixture("transit.hongdae-kspo")),
      transitEn: () => Promise.reject(new Error("down")),
    });
    const resolveTargets = vi.fn(createTargetResolver(null));
    await getRoute({ origin: FAR, venue, now: NOW }, { ...deps, resolveTargets });

    const queries = resolveTargets.mock.calls.map((c) => c[0]);
    expect(queries.length).toBeGreaterThanOrEqual(2);
    expect(queries.find((q) => q.lineName === "9호선")?.expressOnly).toBe(true);
    expect(queries.find((q) => q.lineName === "2호선")?.expressOnly).toBe(false);
  });

  it("resolveTargets가 reject하면 그 구간은 노선 데이터 값", async () => {
    const { deps } = makeDeps(FAR);
    const plain = await getRoute({ origin: FAR, venue, now: NOW }, deps);
    const route = await getRoute(
      { origin: FAR, venue, now: NOW },
      { ...deps, resolveTargets: () => Promise.reject(new Error("down")) },
    );
    expect(route).toEqual(plain);
  });

  it("resolveTargets가 동기로 던져도 경로가 나온다", async () => {
    const { deps } = makeDeps(FAR);
    const plain = await getRoute({ origin: FAR, venue, now: NOW }, deps);
    const route = await getRoute(
      { origin: FAR, venue, now: NOW },
      {
        ...deps,
        resolveTargets: () => {
          throw new Error("boom");
        },
      },
    );
    expect(route).toEqual(plain);
  });
});

const key = (from: LatLng, to: LatLng) => `${from.lat},${from.lng}>${to.lat},${to.lng}`;

describe("getRoute 경로 기준", () => {
  const modes = (routes: { summary: { mode: string } }[] | undefined) => (routes ?? []).map((r) => r.summary.mode);
  const all = (route: Route) => [route, ...(route.alternatives ?? [])];
  const rawRoutes = (raw: Json) => raw.routes as { properties: { totalTime: number }; steps: { path: { points: unknown[] } }[] }[];
  const pick = (raw: Json, indexes: number[]): Json => ({ ...raw, routes: indexes.map((i) => rawRoutes(raw)[i]) });
  const subwayThenNightBus = () => pick(fixture("transit.gwanghwamun-kspo"), [2, 14]);
  const subwayThenBusNoTransfer = (): Json => JSON.parse(JSON.stringify(subwayThenNightBus()).replaceAll("N31(심야)", "301"));
  const onlyKo = (raw: Json) => ({ transitKo: () => Promise.resolve(raw), transitEn: () => Promise.reject(new Error("down")) });

  it("먼 출발지: 모든 경로에 criteria가 있고 기본 경로에 fastest, 세 이름표가 각각 한 번", async () => {
    const { deps } = makeDeps(FAR);
    const route = await getRoute({ origin: FAR, venue, now: NOW }, deps);

    expect(route.criteria).toContain("fastest");
    for (const r of all(route)) {
      expect(r.criteria?.length).toBeGreaterThan(0);
      expect(r.provider.name).toBe("kakao");
    }
    const labels = all(route).flatMap((r) => r.criteria ?? []);
    for (const c of ["fastest", "fewest_transfers", "least_walking"]) {
      expect(labels.filter((l) => l === c)).toHaveLength(1);
    }
  });

  it("먼 출발지: 기본 경로는 0번 5호선 직통이고 id는 route-kspo-dome-r0-<now>", async () => {
    const { deps } = makeDeps(FAR);
    const route = await getRoute({ origin: FAR, venue, now: NOW }, deps);
    expect(route.id).toBe(`route-kspo-dome-r0-${NOW}`);
    expect(route.summary.mode).toBe("subway");
    expect(route.summary.fareWon).toEqual({ min: 1750, max: 1750 });
    expect(kinds(route)).toEqual(TEN_KINDS);
  });

  it("세 기준이 갈리면 대안이 붙고 id가 서로 다르며 대안 안에는 alternatives가 없다", async () => {
    const { deps } = makeDeps(FAR, onlyKo(subwayThenBusNoTransfer()));
    const route = await getRoute({ origin: FAR, venue, now: NOW }, deps);

    expect(route.criteria).toContain("fastest");
    expect(route.summary.mode).toBe("subway");
    expect(route.alternatives?.[0].criteria).toContain("fewest_transfers");
    expect(modes(route.alternatives)).toEqual(["bus"]);
    const ids = all(route).map((r) => r.id);
    expect(ids).toEqual([`route-kspo-dome-r0-${NOW}`, `route-kspo-dome-r1-${NOW}`]);
    for (const alt of route.alternatives!) expect(alt).not.toHaveProperty("alternatives");
  });

  it("가장 빠른 경로가 버스면 기본 경로가 버스다", async () => {
    const raw = pick(fixture("transit.gwanghwamun-kspo"), [0, 5]);
    rawRoutes(raw)[1] = { ...rawRoutes(raw)[1], properties: { ...rawRoutes(raw)[1].properties, totalTime: 1000 } };
    const { deps } = makeDeps(FAR, onlyKo(raw));
    const route = await getRoute({ origin: FAR, venue, now: NOW }, deps);
    expect(route.summary.mode).toBe("bus");
    expect(route.criteria).toContain("fastest");
  });

  it("대중교통은 2번, 도보는 7번 이하이고 같은 구간의 도보는 한 번만 부른다", async () => {
    for (const [origin, o] of [[FAR, {}], [NEAR, {}], [FAR, onlyKo(fixture("transit.hongdae-gocheok"))]] as const) {
      const { deps, fetchTransit, fetchWalk } = makeDeps(origin, o);
      await getRoute({ origin, venue, now: NOW }, deps);
      expect(fetchTransit).toHaveBeenCalledTimes(2);
      const keys = fetchWalk.mock.calls.map((c) => key(c[0], c[1]));
      expect(keys.length).toBeLessThanOrEqual(7);
      expect(new Set(keys).size).toBe(keys.length);
    }
  });

  it("후보가 아닌 경로에는 도보를 부르지 않는다", async () => {
    const { deps, fetchWalk } = makeDeps(FAR, onlyKo(fixture("transit.hongdae-gocheok")));
    await getRoute({ origin: FAR, venue, now: NOW }, deps);
    expect(fetchWalk.mock.calls.length).toBeLessThanOrEqual(6);
  });

  it("둘째 후보를 만들다 실패하면 그 경로만 빠진다", async () => {
    const raw = subwayThenBusNoTransfer();
    rawRoutes(raw)[1].steps[0].path.points = [];
    const { deps } = makeDeps(FAR, onlyKo(raw));
    const route = await getRoute({ origin: FAR, venue, now: NOW }, deps);
    expect(route.id).toBe(`route-kspo-dome-r0-${NOW}`);
    expect(route.criteria).toEqual(["fastest", "fewest_transfers", "least_walking"]);
    expect(route).not.toHaveProperty("alternatives");
  });

  it("첫 후보(최소 시간)를 만들다 실패하면 던진다", async () => {
    const raw = subwayThenBusNoTransfer();
    rawRoutes(raw)[0].steps[0].path.points = [];
    const { deps } = makeDeps(FAR, onlyKo(raw));
    await expect(getRoute({ origin: FAR, venue, now: NOW }, deps)).rejects.toThrow();
  });

  it("버스 후보 구간에는 resolveTargets를 부르지 않고 같은 구간은 한 번만 부른다", async () => {
    const { deps } = makeDeps(FAR, onlyKo(fixture("transit.hongdae-gocheok")));
    const resolveTargets = vi.fn(createTargetResolver(null));
    await getRoute({ origin: FAR, venue, now: NOW }, { ...deps, resolveTargets });

    const queries = resolveTargets.mock.calls.map((c) => `${c[0].lineName}|${c[0].from}|${c[0].to}`);
    expect(new Set(queries).size).toBe(queries.length);
    expect(queries.sort()).toEqual(["1호선|신도림|구일", "2호선|홍대입구|신도림"]);
  });

  it("버스 후보의 도착 도보가 실패해도 기본 경로와 대안이 모두 온다", async () => {
    const raw = subwayThenBusNoTransfer();
    const busSteps = rawRoutes(raw)[1].steps as unknown as { properties: { type: string }; path: { points: number[][] } }[];
    const [lng, lat] = busSteps.filter((s) => s.properties.type === "BUS").at(-1)!.path.points.at(-1)!;
    const { deps: base } = makeDeps(FAR, onlyKo(raw));
    const deps: RouteDeps = {
      ...base,
      fetchWalk: (from, to) =>
        sameLatLng(from, { lat, lng }) && sameLatLng(to, venue.location)
          ? Promise.reject(new Error("down"))
          : base.fetchWalk(from, to),
    };
    const route = await getRoute({ origin: FAR, venue, now: NOW }, deps);
    expect(modes(route.alternatives)).toEqual(["bus"]);
    expect(route.alternatives![0].steps.at(-1)!.kind).toBe("arrive");
  });

  it("가까운 출발지 + 도보가 가장 빠르면 도보만 가는 경로가 fastest", async () => {
    const { deps } = makeDeps(NEAR);
    const route = await getRoute({ origin: NEAR, venue, now: NOW }, deps);
    expect(route.summary.mode).toBe("walk");
    expect(route.id).toBe(`route-kspo-dome-walk-${NOW}`);
    expect(route.criteria).toContain("fastest");
  });

  it("가까운 출발지 + 대중교통 NO_RESULTS + 도보 OK → 도보만 가는 경로에 이름표 셋", async () => {
    const { deps } = makeDeps(NEAR, { transitKo: () => Promise.resolve({ status: "NO_RESULTS" }) });
    const route = await getRoute({ origin: NEAR, venue, now: NOW }, deps);
    expect(route.summary.mode).toBe("walk");
    expect(route.criteria).toEqual(["fastest", "fewest_transfers", "least_walking"]);
    expect(route).not.toHaveProperty("alternatives");
  });

  it("가까운 출발지 + 도보가 더 느리면 기본 경로가 대중교통이다", async () => {
    const slow = fixture("walk.exit3.kspo");
    (slow.route as { properties: { totalTime: number } }).properties.totalTime = 99999;
    const { deps } = makeDeps(NEAR, { walkOnly: () => Promise.resolve(slow) });
    const route = await getRoute({ origin: NEAR, venue, now: NOW }, deps);
    expect(route.summary.mode).toBe("subway");
    expect(route.criteria).toContain("fastest");
  });

  it("낮에는 심야버스만 다니는 경로가 후보에서 빠진다", async () => {
    const { deps } = makeDeps(FAR, onlyKo(subwayThenNightBus()));
    const route = await getRoute({ origin: FAR, venue, now: "2026-12-12T15:00:00+09:00" }, deps);
    expect(route.summary.mode).toBe("subway");
    expect(route.criteria).toEqual(["fastest", "fewest_transfers", "least_walking"]);
    expect(route).not.toHaveProperty("alternatives");
  });

  it("심야 시간에는 심야버스 경로가 대안으로 남는다", async () => {
    const { deps } = makeDeps(FAR, onlyKo(subwayThenNightBus()));
    const route = await getRoute({ origin: FAR, venue, now: "2026-12-13T01:00:00+09:00" }, deps);
    expect(modes(route.alternatives)).toEqual(["bus"]);
    expect(route.alternatives?.[0].steps.flatMap((s) => (s.buses ?? []).map((b) => b.name))).toContain("N31(심야)");
  });
});
