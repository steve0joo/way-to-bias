import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Route, RouteMode } from "@/types/contracts";
import mockRoute from "@/mocks/route.gwanghwamun-kspo.json";
import { assembleRoute, pickTransitRoutes } from "./alternatives";
import { parseTransitRoutes, type ParsedTransitRoute } from "./parseKakao";

function fixture(name: string): unknown {
  return JSON.parse(readFileSync(join(process.cwd(), "tests/fixtures/kakao", name), "utf8"));
}

function route(id: string, mode: RouteMode): Route {
  const copy = structuredClone(mockRoute) as unknown as Route;
  delete copy.alternatives;
  return { ...copy, id, summary: { ...copy.summary, mode } };
}

function parsed(mode: ParsedTransitRoute["mode"], totalSec: number): ParsedTransitRoute {
  return { mode, totalSec, transfers: 0, segments: [] };
}

describe("pickTransitRoutes", () => {
  it("광화문→KSPO: 기본은 첫 지하철 경로, 대안은 버스+지하철·버스의 첫 경로", () => {
    const routes = parseTransitRoutes(fixture("transit.gwanghwamun-kspo.json"))!;
    expect(routes).toHaveLength(15);
    const picked = pickTransitRoutes(routes);
    expect(picked.primary?.mode).toBe("subway");
    expect(picked.primary).toBe(routes[0]);
    expect(picked.others.map((r) => r.mode)).toEqual(["bus_and_subway", "bus"]);
    expect(picked.others[0]).toBe(routes[1]);
    expect(picked.others[1]).toBe(routes[5]);
  });

  it("지하철 경로가 없으면 버스+지하철이 기본", () => {
    const routes = parseTransitRoutes(fixture("transit.gwanghwamun-kspo.json"))!.filter((r) => r.mode !== "subway");
    const picked = pickTransitRoutes(routes);
    expect(picked.primary?.mode).toBe("bus_and_subway");
    expect(picked.others.map((r) => r.mode)).toEqual(["bus"]);
  });

  it("버스만 있으면 버스가 기본이고 대안이 없다", () => {
    const picked = pickTransitRoutes([parsed("bus", 600), parsed("bus", 500)]);
    expect(picked.primary?.mode).toBe("bus");
    expect(picked.primary?.totalSec).toBe(600);
    expect(picked.others).toEqual([]);
  });

  it("null이나 빈 목록이면 기본도 대안도 없다", () => {
    expect(pickTransitRoutes(null)).toEqual({ primary: null, others: [] });
    expect(pickTransitRoutes([])).toEqual({ primary: null, others: [] });
  });

  it("더 빠른 버스 경로가 앞에 있어도 기본은 지하철", () => {
    const bus = parsed("bus", 300);
    const subway = parsed("subway", 3000);
    const picked = pickTransitRoutes([bus, subway]);
    expect(picked.primary).toBe(subway);
    expect(picked.others).toEqual([bus]);
  });
});

describe("assembleRoute", () => {
  const A = route("A", "subway");
  const B = route("B", "bus_and_subway");
  const C = route("C", "bus");
  const W = route("W", "walk");

  it("대중교통 기본 + 다른 유형 대안", () => {
    const result = assembleRoute({ transit: A, others: [B, C], walkOnly: null, preferWalk: false })!;
    expect(result.id).toBe("A");
    expect(result.alternatives?.map((r) => r.id)).toEqual(["B", "C"]);
  });

  it("도보가 기본이 아니면 대안 맨 뒤에 도보", () => {
    const result = assembleRoute({ transit: A, others: [B], walkOnly: W, preferWalk: false })!;
    expect(result.id).toBe("A");
    expect(result.alternatives?.map((r) => r.id)).toEqual(["B", "W"]);
  });

  it("도보가 기본이면 대중교통 기본 경로가 첫 대안", () => {
    const result = assembleRoute({ transit: A, others: [B], walkOnly: W, preferWalk: true })!;
    expect(result.id).toBe("W");
    expect(result.alternatives?.map((r) => r.id)).toEqual(["A", "B"]);
  });

  it("대중교통이 없으면 도보가 기본이고 alternatives 키가 없다", () => {
    const result = assembleRoute({ transit: null, others: [], walkOnly: W, preferWalk: false })!;
    expect(result.id).toBe("W");
    expect("alternatives" in result).toBe(false);
  });

  it("대안이 없으면 alternatives 키가 없다", () => {
    const result = assembleRoute({ transit: A, others: [], walkOnly: null, preferWalk: false })!;
    expect(result.id).toBe("A");
    expect("alternatives" in result).toBe(false);
  });

  it("preferWalk인데 도보 경로가 없으면 대중교통이 기본", () => {
    const result = assembleRoute({ transit: A, others: [B], walkOnly: null, preferWalk: true })!;
    expect(result.id).toBe("A");
    expect(result.alternatives?.map((r) => r.id)).toEqual(["B"]);
  });

  it("둘 다 없으면 null", () => {
    expect(assembleRoute({ transit: null, others: [], walkOnly: null, preferWalk: false })).toBeNull();
    expect(assembleRoute({ transit: null, others: [], walkOnly: null, preferWalk: true })).toBeNull();
  });

  it("대안 항목의 alternatives를 떼고 입력을 고치지 않는다", () => {
    const nestedB: Route = { ...B, alternatives: [C] };
    const withAlt: Route = { ...A, alternatives: [C] };
    const result = assembleRoute({ transit: withAlt, others: [nestedB], walkOnly: W, preferWalk: true })!;
    expect(result.id).toBe("W");
    for (const alt of result.alternatives!) expect("alternatives" in alt).toBe(false);
    expect(withAlt.alternatives?.map((r) => r.id)).toEqual(["C"]);
    expect(nestedB.alternatives?.map((r) => r.id)).toEqual(["C"]);
    expect("alternatives" in W).toBe(false);
    expect(result).not.toBe(W);
  });
});
