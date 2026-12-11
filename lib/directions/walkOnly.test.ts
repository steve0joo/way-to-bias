import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Origin, Venue } from "@/types/contracts";
import { parseWalk, type ParsedWalk } from "./parseKakao";
import { buildWalkRoute, preferWalkOnly, shouldTryWalkOnly, straightDistanceM } from "./walkOnly";

const root = process.cwd();
const venue = JSON.parse(readFileSync(join(root, "mocks/venue.kspo-dome.json"), "utf8")) as Venue;
const walk = parseWalk(JSON.parse(readFileSync(join(root, "tests/fixtures/kakao/walk.exit3.kspo.json"), "utf8")))!;

const origin: Origin = {
  label: "Olympic Park Station",
  location: { lat: walk.points[0].lat + 0.0001, lng: walk.points[0].lng },
  source: "search",
};
const now = "2026-12-12T10:00:00+09:00";

const withDuration = (durationSec: number): ParsedWalk => ({ ...walk, durationSec });

describe("straightDistanceM", () => {
  it("광화문과 올림픽공원 사이가 14.89km의 1% 이내", () => {
    const d = straightDistanceM({ lat: 37.571, lng: 126.9768 }, { lat: 37.5162, lng: 127.1309 });
    expect(Math.abs(d - 14890)).toBeLessThan(148.9);
  });
});

describe("shouldTryWalkOnly", () => {
  it("약 600m 떨어진 두 점은 true", () => {
    expect(shouldTryWalkOnly({ lat: 37.5163, lng: 127.1307 }, { lat: 37.5217, lng: 127.1307 })).toBe(true);
  });
  it("광화문과 올림픽공원은 false", () => {
    expect(shouldTryWalkOnly({ lat: 37.571, lng: 126.9768 }, { lat: 37.5162, lng: 127.1309 })).toBe(false);
  });
  it("같은 점은 true", () => {
    expect(shouldTryWalkOnly(venue.location, venue.location)).toBe(true);
  });
});

describe("preferWalkOnly", () => {
  it("도보 경로가 없으면 false", () => {
    expect(preferWalkOnly(null, 600)).toBe(false);
  });
  it("대중교통이 없으면 true", () => {
    expect(preferWalkOnly(withDuration(480), null)).toBe(true);
  });
  it("도보가 더 빠르거나 같으면 true", () => {
    expect(preferWalkOnly(withDuration(480), 600)).toBe(true);
    expect(preferWalkOnly(withDuration(480), 480)).toBe(true);
  });
  it("도보가 더 느리면 false", () => {
    expect(preferWalkOnly(withDuration(900), 600)).toBe(false);
  });
});

describe("buildWalkRoute", () => {
  const input = { origin, venue, walk, now, providerName: "kakao" };
  const route = buildWalkRoute(input);

  it("walk → arrive 두 단계", () => {
    expect(route.steps.map((s) => s.kind)).toEqual(["walk", "arrive"]);
    expect(route.steps.map((s) => s.id)).toEqual(["s00", "s01"]);
    expect(route.steps.map((s) => s.index)).toEqual([0, 1]);
  });

  it("summary는 도보만", () => {
    expect(route.summary.mode).toBe("walk");
    expect(route.summary.lines).toEqual([]);
    expect(route.summary.transfers).toBe(0);
    expect(route.summary.walkMeters).toBe(walk.distanceM);
    expect(route.summary.totalMinutes).toBeGreaterThanOrEqual(1);
  });

  it("path는 출발지에서 시작하고 pathIndex는 path 안에서 줄어들지 않는다", () => {
    expect(route.path[0]).toEqual(origin.location);
    let prev = -1;
    for (const s of route.steps) {
      expect(s.pathIndex).toBeLessThan(route.path.length);
      expect(s.pathIndex).toBeGreaterThanOrEqual(prev);
      prev = s.pathIndex;
    }
  });

  it("이어지는 같은 점은 하나로 합친다", () => {
    for (let i = 1; i < route.path.length; i++) {
      const a = route.path[i - 1];
      const b = route.path[i];
      expect(a.lat === b.lat && a.lng === b.lng).toBe(false);
    }
  });

  it("walk 단계는 공연장으로 가고 판정과 데이터 빈칸이 없다", () => {
    const w = route.steps[0];
    expect(w.titleEn).toBe(`Walk to ${venue.name.en}`);
    expect(w.instructionEn).toContain(`${Math.max(1, Math.round(walk.durationSec / 60))} min`);
    expect(w.instructionEn).toContain(`${Math.round(walk.distanceM / 10) * 10} m`);
    expect(w.lookFor).toEqual([venue.name]);
    expect(w.avoid).toEqual([]);
    expect(w.anchor).toEqual(venue.location);
    expect(w.pathIndex).toBe(route.path.length - 1);
    expect(w.advance).toBe("geofence");
    expect(w.radiusM).toBe(venue.arrivalRadiusM);
    expect(w.signCheck).toBeUndefined();
    expect(w.dataGaps).toEqual([]);
  });

  it("id·createdAt·provider는 buildRoute와 같은 규칙", () => {
    expect(route.id).toBe(`route-${venue.id}-walk-${now}`);
    expect(route.createdAt).toBe(now);
    expect(route.provider).toEqual({ name: "kakao", fetchedAt: now });
    expect(route.venueId).toBe(venue.id);
    expect(route.origin).toEqual(origin);
  });

  it("같은 입력이면 같은 결과", () => {
    expect(buildWalkRoute(input)).toEqual(route);
  });
});
