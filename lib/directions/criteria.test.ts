import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Route } from "@/types/contracts";
import mockRoute from "@/mocks/route.gwanghwamun-kspo.json";
import { estimatedWalkM, labelRoutes, pickCandidates } from "./criteria";
import { parseTransitRoutes, type ParsedTransitRoute } from "./parseKakao";

function fixture(name: string): unknown {
  return JSON.parse(readFileSync(join(process.cwd(), "tests/fixtures/kakao", name), "utf8"));
}

const gwanghwamun = () => parseTransitRoutes(fixture("transit.gwanghwamun-kspo.json"))!;

function parsed(
  index: number,
  totalSec: number,
  transfers: number,
  walkM: number,
  mode: ParsedTransitRoute["mode"] = "subway",
): ParsedTransitRoute {
  return {
    index,
    mode,
    totalSec,
    totalDistanceM: walkM + 10000,
    transfers,
    segments: [{ kind: "ride", lineName: "5호선", trainTypes: [], stops: ["가", "나"], points: [], distanceM: 10000, durationSec: 0 }],
  };
}

function route(id: string, totalMinutes: number, transfers: number, walkMeters: number): Route {
  const copy = structuredClone(mockRoute) as unknown as Route;
  delete copy.alternatives;
  return { ...copy, id, summary: { ...copy.summary, totalMinutes, transfers, walkMeters } };
}

const ids = (routes: Route[] | undefined) => routes?.map((r) => r.id);

describe("estimatedWalkM", () => {
  it("광화문→KSPO: 총 거리에서 탈것 구간 거리를 뺀다", () => {
    const routes = gwanghwamun();
    expect(estimatedWalkM(routes[0])).toBe(980);
    expect(estimatedWalkM(routes[1])).toBe(920);
  });
});

describe("pickCandidates", () => {
  it("광화문→KSPO: 0번이 최소 시간·최소 환승, 1번이 최소 도보", () => {
    expect(pickCandidates(gwanghwamun()).map((r) => r.index)).toEqual([0, 1]);
  });

  it("환승 0회 경로가 둘이면 빠른 쪽", () => {
    const routes = gwanghwamun();
    expect(routes.filter((r) => r.transfers === 0).map((r) => r.index)).toEqual([0, 14]);
    expect(pickCandidates(routes)[0].index).toBe(0);
  });

  it("세 기준이 모두 다르면 [최소 시간, 최소 환승, 최소 도보]", () => {
    const routes = [parsed(0, 2400, 0, 780), parsed(1, 1560, 1, 900), parsed(2, 1860, 0, 1000)];
    expect(pickCandidates(routes).map((r) => r.index)).toEqual([1, 2, 0]);
  });

  it("모두 같은 경로면 하나", () => {
    const routes = [parsed(0, 1000, 0, 500), parsed(1, 2000, 1, 900)];
    expect(pickCandidates(routes).map((r) => r.index)).toEqual([0]);
  });

  it("totalSec까지 같으면 index가 작은 쪽", () => {
    const routes = [parsed(3, 1000, 1, 500), parsed(1, 1000, 1, 500)];
    expect(pickCandidates(routes).map((r) => r.index)).toEqual([1]);
  });

  it("같은 기준 값이면 totalSec가 작은 쪽", () => {
    const routes = [parsed(0, 1200, 0, 500), parsed(1, 1000, 0, 500), parsed(2, 900, 2, 800)];
    expect(pickCandidates(routes).map((r) => r.index)).toEqual([2, 1]);
  });

  it("가장 빠른 경로가 버스이면 버스가 최소 시간 후보", () => {
    const routes = [parsed(0, 2000, 0, 500, "subway"), parsed(1, 1500, 0, 500, "bus")];
    expect(pickCandidates(routes)[0].mode).toBe("bus");
  });

  it("null, 빈 목록이면 []", () => {
    expect(pickCandidates(null)).toEqual([]);
    expect(pickCandidates([])).toEqual([]);
  });
});

describe("labelRoutes", () => {
  it("한 경로가 세 기준 모두면 대안이 없다", () => {
    const result = labelRoutes({ transit: [route("A", 50, 0, 800), route("B", 60, 1, 840)], walkOnly: null })!;
    expect(result.id).toBe("A");
    expect(result.criteria).toEqual(["fastest", "fewest_transfers", "least_walking"]);
    expect("alternatives" in result).toBe(false);
  });

  it("세 기준이 다르면 대안은 fewest_transfers, least_walking 순서", () => {
    const result = labelRoutes({
      transit: [route("A", 26, 1, 900), route("C", 40, 0, 780), route("B", 31, 0, 1000)],
      walkOnly: null,
    })!;
    expect(result.id).toBe("A");
    expect(result.criteria).toEqual(["fastest"]);
    expect(ids(result.alternatives)).toEqual(["B", "C"]);
    expect(result.alternatives![0].criteria).toEqual(["fewest_transfers"]);
    expect(result.alternatives![1].criteria).toEqual(["least_walking"]);
    for (const alt of result.alternatives!) expect("alternatives" in alt).toBe(false);
  });

  it("한 경로가 두 기준이면 이름표 둘", () => {
    const result = labelRoutes({ transit: [route("A", 30, 1, 700), route("B", 35, 0, 900)], walkOnly: null })!;
    expect(result.criteria).toEqual(["fastest", "least_walking"]);
    expect(ids(result.alternatives)).toEqual(["B"]);
    expect(result.alternatives![0].criteria).toEqual(["fewest_transfers"]);
  });

  it("도보만 가는 경로도 같은 규칙으로 견준다", () => {
    const result = labelRoutes({ transit: [route("A", 12, 0, 300)], walkOnly: route("W", 10, 0, 700) })!;
    expect(result.id).toBe("W");
    expect(result.criteria).toEqual(["fastest", "fewest_transfers"]);
    expect(ids(result.alternatives)).toEqual(["A"]);
    expect(result.alternatives![0].criteria).toEqual(["least_walking"]);
  });

  it("시간이 같으면 도보만 가는 경로가 fastest", () => {
    const result = labelRoutes({ transit: [route("A", 12, 0, 300)], walkOnly: route("W", 12, 0, 700) })!;
    expect(result.id).toBe("W");
    expect(result.criteria).toContain("fastest");
  });

  it("도보가 느리고 더 걸으면 결과에 없다", () => {
    const result = labelRoutes({ transit: [route("A", 12, 0, 300)], walkOnly: route("W", 20, 0, 1500) })!;
    expect(result.id).toBe("A");
    expect(result.criteria).toEqual(["fastest", "fewest_transfers", "least_walking"]);
    expect("alternatives" in result).toBe(false);
  });

  it("transit 순서가 앞선 쪽이 동률에서 이긴다", () => {
    const result = labelRoutes({ transit: [route("A", 20, 0, 500), route("B", 20, 0, 500)], walkOnly: null })!;
    expect(result.id).toBe("A");
    expect("alternatives" in result).toBe(false);
  });

  it("도보만 있으면 이름표 셋, 둘 다 없으면 null", () => {
    const result = labelRoutes({ transit: [], walkOnly: route("W", 10, 0, 700) })!;
    expect(result.id).toBe("W");
    expect(result.criteria).toEqual(["fastest", "fewest_transfers", "least_walking"]);
    expect("alternatives" in result).toBe(false);
    expect(labelRoutes({ transit: [], walkOnly: null })).toBeNull();
  });

  it("입력의 alternatives와 옛 criteria는 새로 정하고 입력은 그대로 둔다", () => {
    const a = { ...route("A", 26, 1, 900), criteria: ["least_walking" as const], alternatives: [route("X", 1, 0, 1)] };
    const b = { ...route("B", 31, 0, 1000), alternatives: [route("Y", 1, 0, 1)] };
    const c = route("C", 40, 0, 780);
    const before = structuredClone([a, b, c]);
    const result = labelRoutes({ transit: [a, b, c], walkOnly: null })!;
    expect(result.criteria).toEqual(["fastest"]);
    expect(ids(result.alternatives)).toEqual(["B", "C"]);
    expect("alternatives" in result.alternatives![0]).toBe(false);
    expect([a, b, c]).toEqual(before);
  });
});
