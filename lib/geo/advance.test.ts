import { describe, expect, it } from "vitest";
import type { Route } from "@/types/contracts";
import route from "@/mocks/route.gwanghwamun-kspo.json";
import { advanceByFix } from "./advance";

const steps = (route as Route).steps;
const s00Anchor = steps[0].anchor;

describe("advanceByFix", () => {
  it("moves past the first walk step when the fix is inside its geofence", () => {
    expect(advanceByFix(steps, 0, { position: s00Anchor, accuracyM: 10 })).toBe(1);
  });

  it("stays when accuracy is worse than 100 m", () => {
    expect(advanceByFix(steps, 0, { position: s00Anchor, accuracyM: 150 })).toBe(0);
  });

  it("does not go back from a manual underground step", () => {
    expect(advanceByFix(steps, 1, { position: s00Anchor, accuracyM: 10 })).toBe(1);
  });

  it("skips ahead past the exit step when the fix is at its anchor", () => {
    expect(advanceByFix(steps, 1, { position: { lat: 37.5163, lng: 127.1307 }, accuracyM: 20 })).toBe(8);
  });

  it("does not pass the last step", () => {
    expect(advanceByFix(steps, 8, { position: { lat: 37.5194, lng: 127.1272 }, accuracyM: 10 })).toBe(9);
    expect(advanceByFix(steps, 9, { position: { lat: 37.5194, lng: 127.1272 }, accuracyM: 10 })).toBe(9);
  });

  it("stays when the fix is in no geofence", () => {
    expect(advanceByFix(steps, 3, { position: { lat: 37.55, lng: 127.05 }, accuracyM: 10 })).toBe(3);
  });
});
