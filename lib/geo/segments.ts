import type { LatLng, Route, RouteStep } from "@/types/contracts";

export type PathSegment = { path: LatLng[]; transit: boolean; lineColor: string | null };

type IndexRange = { start: number; end: number; transit: boolean; lineColor: string | null };

const TRANSIT_KINDS = new Set<RouteStep["kind"]>(["ride", "bus_ride"]);

export function routeSegments(route: Route): PathSegment[] {
  const ranges: IndexRange[] = [];
  let start = 0;
  for (const step of route.steps) {
    const end = step.pathIndex;
    const transit = TRANSIT_KINDS.has(step.kind);
    const lineColor = step.kind === "ride" ? (step.line?.color ?? null) : null;
    if (end > start) {
      const previous = ranges.at(-1);
      if (previous && previous.transit === transit && previous.lineColor === lineColor && previous.end === start) {
        previous.end = end;
      } else {
        ranges.push({ start, end, transit, lineColor });
      }
    }
    start = Math.max(start, end);
  }
  return ranges.map(({ start, end, transit, lineColor }) => ({
    transit,
    lineColor,
    path: route.path.slice(start, end + 1),
  }));
}
