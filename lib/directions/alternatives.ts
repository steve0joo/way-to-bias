import type { Route } from "@/types/contracts";
import type { ParsedTransitRoute } from "./parseKakao";

export type PickedTransit = {
  primary: ParsedTransitRoute | null;
  others: ParsedTransitRoute[];
};

const TRANSIT_MODE_ORDER: ParsedTransitRoute["mode"][] = ["subway", "bus_and_subway", "bus"];

export function pickTransitRoutes(routes: ParsedTransitRoute[] | null): PickedTransit {
  const firstOfEachMode = TRANSIT_MODE_ORDER.flatMap((mode) => {
    const first = (routes ?? []).find((r) => r.mode === mode);
    return first ? [first] : [];
  });
  const [primary = null, ...others] = firstOfEachMode;
  return { primary, others };
}

function withoutAlternatives(route: Route): Route {
  const { alternatives: _dropped, ...rest } = route;
  void _dropped;
  return rest;
}

export function assembleRoute(input: {
  transit: Route | null;
  others: Route[];
  walkOnly: Route | null;
  preferWalk: boolean;
}): Route | null {
  const { transit, others, walkOnly, preferWalk } = input;
  const walkIsPrimary = walkOnly !== null && (preferWalk || transit === null);
  const primary = walkIsPrimary ? walkOnly : transit;
  if (primary === null) return null;

  const rest = walkIsPrimary
    ? [...(transit ? [transit] : []), ...others]
    : [...others, ...(walkOnly ? [walkOnly] : [])];

  const base = withoutAlternatives(primary);
  if (rest.length === 0) return base;
  return { ...base, alternatives: rest.map(withoutAlternatives) };
}
