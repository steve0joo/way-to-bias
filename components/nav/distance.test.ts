import { describe, expect, it } from "vitest";
import { distanceLabel } from "./distance";

describe("distanceLabel", () => {
  it.each([
    [0, "0 m"],
    [4, "0 m"],
    [5, "10 m"],
    [38, "40 m"],
    [994, "990 m"],
    [995, "1.0 km"],
    [999, "1.0 km"],
    [1000, "1.0 km"],
    [1234, "1.2 km"],
    [12960, "13.0 km"],
  ])("labels %d meters as %s", (meters, label) => {
    expect(distanceLabel(meters)).toBe(label);
  });
});
