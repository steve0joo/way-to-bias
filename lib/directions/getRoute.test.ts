import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import venueMock from "@/mocks/venue.kspo-dome.json";
import type { LatLng, Origin, Venue } from "@/types/contracts";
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
  it("먼 출발지: 대중교통 2회(한 번은 en) + 도보 2회로 10단계 경로를 만든다", async () => {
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
    expect(fetchWalk).toHaveBeenCalledTimes(2);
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
    expect(fetchWalk).toHaveBeenCalledTimes(3);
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

    expect(custom).toHaveBeenCalledTimes(1);
    expect(custom).toHaveBeenCalledWith(
      { lineName: "5호선", from: "광화문", to: "올림픽공원", next: "종로3가", expressOnly: false },
      NOW,
    );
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
