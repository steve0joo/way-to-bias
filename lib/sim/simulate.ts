import { pointAlong } from "@/lib/geo/geo";
import type { LatLng, Route } from "@/types/contracts";

export type SimFrame = { position: LatLng; headingDeg: number | null; stepIndex: number; paused: boolean; done: boolean };

export function simulate(route: Route, fromStep: number, elapsedMs: number, segmentMs: number, dwellMs = 2000): SimFrame {
  const { steps, path } = route;
  const lastStep = steps.length - 1;
  let stepIndex = Math.min(Math.max(fromStep, 0), lastStep);
  let remainingMs = Math.max(elapsedMs, 0);

  for (;;) {
    const start = stepIndex === 0 ? 0 : steps[stepIndex - 1].pathIndex;
    const end = steps[stepIndex].pathIndex;
    if (stepIndex === lastStep) {
      return { position: path[end], headingDeg: null, stepIndex, paused: false, done: true };
    }
    if (steps[stepIndex].signCheck) {
      return { position: path[start], headingDeg: null, stepIndex, paused: true, done: false };
    }
    const durationMs = start === end ? dwellMs : segmentMs;
    if (remainingMs < durationMs) {
      const { position, headingDeg } = pointAlong(path, start, end, remainingMs / durationMs);
      return { position, headingDeg, stepIndex, paused: false, done: false };
    }
    remainingMs -= durationMs;
    stepIndex += 1;
  }
}
