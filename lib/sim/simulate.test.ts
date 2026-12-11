import { describe, expect, it } from "vitest";
import routeJson from "@/mocks/route.gwanghwamun-kspo.json";
import { pointAlong } from "@/lib/geo/geo";
import type { Route } from "@/types/contracts";
import { simulate } from "./simulate";

const route = routeJson as Route;
const path = route.path;
const SEGMENT_MS = 6000;

function isBetween(value: number, a: number, b: number) {
  return value >= Math.min(a, b) && value <= Math.max(a, b);
}

describe("simulate", () => {
  it("starts at the first path point on step 0", () => {
    const frame = simulate(route, 0, 0, SEGMENT_MS);
    expect(frame.position).toEqual(path[0]);
    expect(frame.stepIndex).toBe(0);
  });

  it("is halfway along the step 0 segment after half the segment time, with a heading", () => {
    const frame = simulate(route, 0, 3000, SEGMENT_MS);
    expect(frame.position).toEqual(pointAlong(path, 0, 2, 0.5).position);
    expect(frame.stepIndex).toBe(0);
    expect(frame.headingDeg).not.toBeNull();
  });

  it("enters step 1 when the step 0 segment ends", () => {
    expect(simulate(route, 0, 6000, SEGMENT_MS).stepIndex).toBe(1);
  });

  it("dwells on steps that stay at the same path point", () => {
    expect(simulate(route, 0, 8000, SEGMENT_MS).stepIndex).toBe(2);
    expect(simulate(route, 0, 10000, SEGMENT_MS).stepIndex).toBe(3);
  });

  it("has no heading while dwelling at the same path point", () => {
    const frame = simulate(route, 1, 0, SEGMENT_MS);
    expect(frame.stepIndex).toBe(1);
    expect(frame.headingDeg).toBeNull();
  });

  it("pauses on entering a step with a sign check", () => {
    const frame = simulate(route, 0, 12000, SEGMENT_MS);
    expect(frame.stepIndex).toBe(4);
    expect(frame.paused).toBe(true);
  });

  it("stays paused at the sign check step however long it waits", () => {
    const frame = simulate(route, 0, 999999, SEGMENT_MS);
    expect(frame.stepIndex).toBe(4);
    expect(frame.paused).toBe(true);
    expect(frame.position).toEqual(path[2]);
  });

  it("pauses on the board step because it is also a decision point", () => {
    const frame = simulate(route, 5, 0, SEGMENT_MS);
    expect(frame.stepIndex).toBe(5);
    expect(frame.paused).toBe(true);
  });

  it("moves between path[2] and path[9] halfway through the ride step", () => {
    const frame = simulate(route, 6, 3000, SEGMENT_MS);
    expect(frame.stepIndex).toBe(6);
    expect(isBetween(frame.position.lat, path[2].lat, path[9].lat)).toBe(true);
    expect(isBetween(frame.position.lng, path[2].lng, path[9].lng)).toBe(true);
    expect(frame.position).not.toEqual(path[2]);
    expect(frame.position).not.toEqual(path[9]);
  });

  it("enters step 7 when the ride segment ends", () => {
    expect(simulate(route, 6, 6000, SEGMENT_MS).stepIndex).toBe(7);
  });

  it("is done on the last step and never goes past it", () => {
    const frame = simulate(route, 6, 18000, SEGMENT_MS);
    expect(frame.stepIndex).toBe(9);
    expect(frame.done).toBe(true);
    const later = simulate(route, 6, 999999, SEGMENT_MS);
    expect(later.stepIndex).toBe(9);
    expect(later.done).toBe(true);
  });

  it("takes the same time per segment regardless of its length", () => {
    expect(simulate(route, 0, 3000, 3000).stepIndex).toBe(1);
  });
});
