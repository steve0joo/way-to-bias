import { describe, expect, it } from "vitest";
import { bearingDeg, distanceM, pointAlong } from "./geo";

describe("distanceM", () => {
  it("measures Gwanghwamun to KSPO Dome within 1% of 14890 m", () => {
    const d = distanceM({ lat: 37.571, lng: 126.9768 }, { lat: 37.5162, lng: 127.1309 });
    expect(d).toBeGreaterThan(14890 * 0.99);
    expect(d).toBeLessThan(14890 * 1.01);
  });

  it("is zero for the same point", () => {
    expect(distanceM({ lat: 37.5, lng: 127 }, { lat: 37.5, lng: 127 })).toBe(0);
  });
});

describe("bearingDeg", () => {
  it("is 0 when moving due north", () => {
    expect(bearingDeg({ lat: 37.5, lng: 127 }, { lat: 37.6, lng: 127 })).toBeCloseTo(0, 0);
  });

  it("is 90 when moving due east", () => {
    const b = bearingDeg({ lat: 37.5, lng: 127 }, { lat: 37.5, lng: 127.001 });
    expect(Math.abs(b - 90)).toBeLessThanOrEqual(0.5);
  });

  it("stays in [0, 360) when moving west", () => {
    const b = bearingDeg({ lat: 37.5, lng: 127 }, { lat: 37.5, lng: 126.999 });
    expect(Math.abs(b - 270)).toBeLessThanOrEqual(0.5);
  });

  it("stays in [0, 360) when moving slightly west of north", () => {
    const b = bearingDeg({ lat: 37.5, lng: 127 }, { lat: 37.6, lng: 126.9999 });
    expect(b).toBeGreaterThanOrEqual(0);
    expect(b).toBeLessThan(360);
    expect(b).toBeGreaterThan(359);
  });
});

describe("pointAlong", () => {
  const path = [
    { lat: 37.5, lng: 127 },
    { lat: 37.501, lng: 127 },
    { lat: 37.502, lng: 127 },
  ];

  it("returns the middle point at fraction 0.5 when both segments are equally long", () => {
    const { position, headingDeg } = pointAlong(path, 0, 2, 0.5);
    expect(position.lat).toBeCloseTo(37.501, 6);
    expect(position.lng).toBeCloseTo(127, 6);
    expect(headingDeg).toBeCloseTo(0, 0);
  });

  it("returns the ends at fraction 0 and 1", () => {
    expect(pointAlong(path, 0, 2, 0).position).toEqual(path[0]);
    expect(pointAlong(path, 0, 2, 1).position).toEqual(path[2]);
  });

  it("returns that point with null heading when from equals to", () => {
    expect(pointAlong(path, 1, 1, 0.5)).toEqual({ position: path[1], headingDeg: null });
  });
});
