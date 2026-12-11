import type { RideQuery, RideTargets, TargetResolver } from "@/lib/lines/resolveTargets";
import type { LatLng, Origin, Route, Venue } from "@/types/contracts";
import { assembleRoute, pickTransitRoutes } from "./alternatives";
import { buildRoute, findAccess } from "./buildSteps";
import { pairTransitNames, type EnNames } from "./pairNames";
import {
  parseTransitRoutes,
  parseWalk,
  type ParsedRide,
  type ParsedSegment,
  type ParsedTransitRoute,
  type ParsedWalk,
} from "./parseKakao";
import { buildWalkRoute, preferWalkOnly, shouldTryWalkOnly } from "./walkOnly";

export class RouteNotFoundError extends Error {
  constructor(message = "No route found") {
    super(message);
    this.name = "RouteNotFoundError";
  }
}

export type RouteDeps = {
  fetchTransit(from: LatLng, to: LatLng, lang?: "en"): Promise<unknown>;
  fetchWalk(from: LatLng, to: LatLng): Promise<unknown>;
  resolveTargets?: TargetResolver;
};

const PROVIDER_NAME = "kakao";

type WalkCall = (from: LatLng, to: LatLng) => Promise<ParsedWalk | null>;
type RideCall = (ride: ParsedRide) => Promise<RideTargets | null>;

function orNull<T>(promise: Promise<T>): Promise<T | null> {
  return promise.catch(() => null);
}

function once<A extends unknown[], T>(keyOf: (...args: A) => string, load: (...args: A) => Promise<T>) {
  const calls = new Map<string, Promise<T>>();
  return (...args: A): Promise<T> => {
    const key = keyOf(...args);
    const cached = calls.get(key);
    if (cached) return cached;
    const pending = load(...args);
    calls.set(key, pending);
    return pending;
  };
}

const pointKey = (p: LatLng) => `${p.lat},${p.lng}`;

function walkCall(deps: RouteDeps): WalkCall {
  return once(
    (from: LatLng, to: LatLng) => `${pointKey(from)}>${pointKey(to)}`,
    async (from: LatLng, to: LatLng) => parseWalk(await orNull(deps.fetchWalk(from, to))),
  );
}

function rideQuery(ride: ParsedRide): RideQuery {
  return {
    lineName: ride.lineName,
    from: ride.stops[0],
    to: ride.stops[ride.stops.length - 1],
    next: ride.stops[1],
    expressOnly: ride.trainTypes.length === 1 && ride.trainTypes[0] === "급행",
  };
}

function rideCall(resolve: TargetResolver | undefined, now: string): RideCall | null {
  if (!resolve) return null;
  return once(
    (ride: ParsedRide) => JSON.stringify(rideQuery(ride)),
    async (ride: ParsedRide) => {
      try {
        return await resolve(rideQuery(ride), now);
      } catch {
        return null;
      }
    },
  );
}

function arrivalStart(venue: Venue, last: ParsedSegment): LatLng {
  if (last.kind === "ride") {
    const lastStop = last.stops[last.stops.length - 1];
    const exit = findAccess(venue, lastStop)?.exitLocation;
    if (exit) return exit;
  }
  return last.points[last.points.length - 1];
}

async function buildTransitRoute(
  input: { origin: Origin; venue: Venue; now: string },
  transit: ParsedTransitRoute,
  enNames: EnNames | null,
  calls: { walk: WalkCall; ride: RideCall | null },
): Promise<Route> {
  const { origin, venue, now } = input;
  const segments = transit.segments;
  const rides = segments.filter((s): s is ParsedRide => s.kind === "ride");
  const resolveRide = calls.ride;
  const [originWalk, arrivalWalk, rideTargets] = await Promise.all([
    calls.walk(origin.location, segments[0].points[0]),
    calls.walk(arrivalStart(venue, segments[segments.length - 1]), venue.location),
    resolveRide ? Promise.all(rides.map((ride) => resolveRide(ride))) : Promise.resolve(undefined),
  ]);
  return buildRoute({
    origin,
    venue,
    transit,
    originWalk,
    arrivalWalk,
    now,
    providerName: PROVIDER_NAME,
    enNames,
    ...(rideTargets ? { rideTargets } : {}),
  });
}

export async function getRoute(
  input: { origin: Origin; venue: Venue; now: string },
  deps: RouteDeps,
): Promise<Route> {
  const { origin, venue, now } = input;
  const walk = walkCall(deps);
  const calls = { walk, ride: rideCall(deps.resolveTargets, now) };
  const tryWalkOnly = shouldTryWalkOnly(origin.location, venue.location);

  const [rawKo, rawEn, walkOnly] = await Promise.all([
    deps.fetchTransit(origin.location, venue.location),
    orNull(deps.fetchTransit(origin.location, venue.location, "en")),
    tryWalkOnly ? walk(origin.location, venue.location) : Promise.resolve(null),
  ]);

  const { primary, others } = pickTransitRoutes(parseTransitRoutes(rawKo));
  const enNames = rawEn === null ? null : pairTransitNames(rawKo, rawEn);
  const build = (transit: ParsedTransitRoute) => buildTransitRoute(input, transit, enNames, calls);

  const [transitRoute, ...otherRoutes] = await Promise.all([
    primary ? build(primary) : Promise.resolve(null),
    ...others.map((transit) => orNull(build(transit))),
  ]);

  const route = assembleRoute({
    transit: transitRoute,
    others: otherRoutes.filter((r): r is Route => r !== null),
    walkOnly: walkOnly && buildWalkRoute({ origin, venue, walk: walkOnly, now, providerName: PROVIDER_NAME }),
    preferWalk: preferWalkOnly(walkOnly, primary?.totalSec ?? null),
  });
  if (!route) throw new RouteNotFoundError();
  return route;
}
