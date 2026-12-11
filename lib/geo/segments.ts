import type { LatLng, Route } from "@/types/contracts";

export type PathSegment = { path: LatLng[]; lineColor: string | null };

type IndexRange = { start: number; end: number; lineColor: string | null };

export function routeSegments(route: Route): PathSegment[] {
  const ranges: IndexRange[] = [];
  let start = 0;
  for (const step of route.steps) {
    const end = step.pathIndex;
    const lineColor = step.kind === "ride" ? (step.line?.color ?? null) : null;
    if (end > start) {
      const previous = ranges.at(-1);
      if (previous && previous.lineColor === lineColor && previous.end === start) {
        previous.end = end;
      } else {
        ranges.push({ start, end, lineColor });
      }
    }
    start = Math.max(start, end);
  }
  return ranges.map(({ start, end, lineColor }) => ({
    lineColor,
    path: route.path.slice(start, end + 1),
  }));
}
