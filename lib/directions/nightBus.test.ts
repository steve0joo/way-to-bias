import { describe, expect, it } from "vitest";
import { withoutNightBuses } from "./nightBus";
import type { ParsedBus, ParsedTransitRoute } from "./parseKakao";

const DAY = "2026-12-12T15:00:00+09:00";

function bus(...names: string[]): ParsedBus {
  return { kind: "bus", buses: names.map((name) => ({ name, type: "간선" })), stops: ["가", "나"], points: [], distanceM: 5000, durationSec: 600 };
}

function route(index: number, ...segments: ParsedTransitRoute["segments"]): ParsedTransitRoute {
  return { index, mode: "bus", totalSec: 1800, totalDistanceM: 6000, transfers: 0, segments };
}

const busNames = (r: ParsedTransitRoute) =>
  r.segments.filter((s): s is ParsedBus => s.kind === "bus").map((s) => s.buses.map((b) => b.name));

describe("withoutNightBuses", () => {
  it("낮에는 심야버스만 다니는 구간이 있는 경로를 뺀다", () => {
    const routes = [route(0, bus("3413")), route(1, bus("N31(심야)")), route(2, bus("N30(심야)"), bus("3214"))];
    expect(withoutNightBuses(routes, DAY).map((r) => r.index)).toEqual([0]);
  });

  it("낮에는 함께 묶인 버스에서 심야버스만 빼고 경로는 남긴다", () => {
    const [kept] = withoutNightBuses([route(8, bus("708", "N51(심야)"))], DAY);
    expect(kept.index).toBe(8);
    expect(busNames(kept)).toEqual([["708"]]);
  });

  it("입력을 바꾸지 않는다", () => {
    const routes = [route(0, bus("708", "N51(심야)"))];
    withoutNightBuses(routes, DAY);
    expect(busNames(routes[0])).toEqual([["708", "N51(심야)"]]);
  });

  it("심야버스가 없는 경로와 지하철 구간은 그대로 둔다", () => {
    const subway = route(0, { kind: "ride", lineName: "5호선", trainTypes: [], stops: ["가", "나"], points: [], distanceM: 5000, durationSec: 600 });
    const routes = [subway, route(1, bus("3413", "3323"))];
    expect(withoutNightBuses(routes, DAY)).toEqual(routes);
  });

  it.each(["2026-12-12T23:00:00+09:00", "2026-12-13T00:30:00+09:00", "2026-12-13T05:59:59+09:00"])(
    "심야 시간(%s)에는 그대로 둔다",
    (now) => {
      const routes = [route(0, bus("N31(심야)")), route(1, bus("708", "N51(심야)"))];
      expect(withoutNightBuses(routes, now)).toEqual(routes);
    },
  );

  it.each(["2026-12-12T06:00:00+09:00", "2026-12-12T22:59:59+09:00"])("심야 시간이 아니면(%s) 뺀다", (now) => {
    expect(withoutNightBuses([route(0, bus("N31(심야)"))], now)).toEqual([]);
  });

  it("null이면 null", () => {
    expect(withoutNightBuses(null, DAY)).toBeNull();
  });
});
