import { describe, expect, it } from "vitest";
import type { Route, RouteStep } from "@/types/contracts";
import routeMock from "@/mocks/route.gwanghwamun-kspo.json";
import { routeSegments } from "./segments";

const route = routeMock as Route;

describe("routeSegments", () => {
  it("splits the mock route into a walk, a Line 5 ride and a walk", () => {
    expect(routeSegments(route)).toEqual([
      { lineColor: null, path: route.path.slice(0, 3) },
      { lineColor: "#996CAC", path: route.path.slice(2, 10) },
      { lineColor: null, path: route.path.slice(9, 13) },
    ]);
  });

  it("drops steps at the same point and merges neighbouring segments of the same color", () => {
    const segments = routeSegments(route);
    expect(segments.every((segment) => segment.path.length >= 2)).toBe(true);
    for (let i = 1; i < segments.length; i++) {
      expect(segments[i].lineColor).not.toBe(segments[i - 1].lineColor);
    }
  });

  it("colors only ride steps and keeps the transfer between two rides as a walk", () => {
    const ride = route.steps.find((step) => step.kind === "ride") as RouteStep;
    const rideIndex = route.steps.indexOf(ride);
    const line2 = { id: "2", name: { ko: "2호선", en: "Line 2" }, color: "#00A84D" };
    const line9 = { id: "9", name: { ko: "9호선", en: "Line 9" }, color: "#BDB092" };
    const transferRoute: Route = {
      ...route,
      steps: [
        ...route.steps.slice(0, rideIndex),
        { ...ride, id: "r1", line: line2, pathIndex: 5 },
        { ...ride, id: "t1", kind: "transfer", line: line2, pathIndex: 6 },
        { ...ride, id: "r2", line: line9, pathIndex: 9 },
        ...route.steps.slice(rideIndex + 1),
      ],
    };

    expect(routeSegments(transferRoute)).toEqual([
      { lineColor: null, path: route.path.slice(0, 3) },
      { lineColor: "#00A84D", path: route.path.slice(2, 6) },
      { lineColor: null, path: route.path.slice(5, 7) },
      { lineColor: "#BDB092", path: route.path.slice(6, 10) },
      { lineColor: null, path: route.path.slice(9, 13) },
    ]);
  });

  it("returns no segments for a route whose steps share one point", () => {
    const steps = route.steps.map((step) => ({ ...step, pathIndex: 0 }));
    expect(routeSegments({ ...route, steps })).toEqual([]);
  });
});
