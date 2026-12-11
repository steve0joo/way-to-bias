import type { RouteStep } from "@/types/contracts";
import { distanceM } from "./geo";
import type { Fix } from "./position";

const MAX_ACCURACY_M = 100;

export function advanceByFix(steps: RouteStep[], current: number, fix: Fix): number {
  if (fix.accuracyM > MAX_ACCURACY_M) return current;
  for (let j = steps.length - 1; j >= current; j--) {
    const step = steps[j];
    if (step.advance !== "geofence" || step.radiusM === undefined) continue;
    if (distanceM(fix.position, step.anchor) <= step.radiusM) return Math.min(j + 1, steps.length - 1);
  }
  return current;
}
