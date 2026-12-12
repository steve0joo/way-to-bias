import type { Route, RouteCriterion } from "@/types/contracts";
import type { ParsedTransitRoute } from "./parseKakao";

const CRITERIA_ORDER: RouteCriterion[] = ["fastest", "fewest_transfers", "least_walking"];

export function estimatedWalkM(route: ParsedTransitRoute): number {
  const vehicleM = route.segments
    .filter((s) => s.kind === "ride" || s.kind === "bus")
    .reduce((sum, s) => sum + s.distanceM, 0);
  return route.totalDistanceM - vehicleM;
}

function best<T>(items: T[], keys: ((item: T) => number)[]): T {
  return items.reduce((winner, item) => {
    for (const key of keys) {
      const diff = key(item) - key(winner);
      if (diff !== 0) return diff < 0 ? item : winner;
    }
    return winner;
  });
}

export function pickCandidates(routes: ParsedTransitRoute[] | null): ParsedTransitRoute[] {
  if (!routes || routes.length === 0) return [];
  const totalSec = (r: ParsedTransitRoute) => r.totalSec;
  const index = (r: ParsedTransitRoute) => r.index;
  const picked = [
    best(routes, [totalSec, index]),
    best(routes, [(r) => r.transfers, totalSec, index]),
    best(routes, [estimatedWalkM, totalSec, index]),
  ];
  return [...new Set(picked)];
}

function withoutAlternatives(route: Route): Route {
  const copy = { ...route };
  delete copy.alternatives;
  return copy;
}

export function labelRoutes(input: { transit: Route[]; walkOnly: Route | null }): Route | null {
  const candidates = input.walkOnly ? [input.walkOnly, ...input.transit] : input.transit;
  if (candidates.length === 0) return null;
  const minutes = (r: Route) => r.summary.totalMinutes;
  const winners: Record<RouteCriterion, Route> = {
    fastest: best(candidates, [minutes]),
    fewest_transfers: best(candidates, [(r) => r.summary.transfers, minutes]),
    least_walking: best(candidates, [(r) => r.summary.walkMeters, minutes]),
  };

  const labeled = (route: Route): Route => ({
    ...withoutAlternatives(route),
    criteria: CRITERIA_ORDER.filter((c) => winners[c] === route),
  });

  const primary = winners.fastest;
  const others = [...new Set([winners.fewest_transfers, winners.least_walking])].filter((r) => r !== primary);
  const result = labeled(primary);
  if (others.length > 0) result.alternatives = others.map(labeled);
  return result;
}
