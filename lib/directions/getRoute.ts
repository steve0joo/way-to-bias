import type { RideTargets, TargetResolver } from "@/lib/lines/resolveTargets";
import type { LatLng, Origin, Route, Venue } from "@/types/contracts";
import { buildRoute, findAccess } from "./buildSteps";
import { pairTransitNames } from "./pairNames";
import { parseTransit, parseWalk, type ParsedRide, type ParsedTransit, type ParsedWalk } from "./parseKakao";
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

function orNull<T>(promise: Promise<T>): Promise<T | null> {
  return promise.catch(() => null);
}

async function walkOrNull(deps: RouteDeps, from: LatLng, to: LatLng): Promise<ParsedWalk | null> {
  return parseWalk(await orNull(deps.fetchWalk(from, to)));
}

async function targetsOrNull(resolve: TargetResolver, ride: ParsedRide, now: string): Promise<RideTargets | null> {
  try {
    return await resolve(
      {
        lineName: ride.lineName,
        from: ride.stops[0],
        to: ride.stops[ride.stops.length - 1],
        next: ride.stops[1],
        expressOnly: ride.trainTypes.length === 1 && ride.trainTypes[0] === "급행",
      },
      now,
    );
  } catch {
    return null;
  }
}

function resolveRides(deps: RouteDeps, rides: ParsedRide[], now: string): Promise<(RideTargets | null)[] | undefined> {
  const resolve = deps.resolveTargets;
  if (!resolve) return Promise.resolve(undefined);
  return Promise.all(rides.map((ride) => targetsOrNull(resolve, ride, now)));
}

function arrivalStart(venue: Venue, lastRide: ParsedRide): LatLng {
  const lastStop = lastRide.stops[lastRide.stops.length - 1];
  return findAccess(venue, lastStop)?.exitLocation ?? lastRide.points[lastRide.points.length - 1];
}

async function buildTransitRoute(
  input: { origin: Origin; venue: Venue; now: string },
  transit: ParsedTransit,
  rawKo: unknown,
  rawEn: unknown,
  deps: RouteDeps,
): Promise<Route> {
  const { origin, venue, now } = input;
  const rides = transit.segments.filter((s): s is ParsedRide => s.kind === "ride");
  const [originWalk, arrivalWalk, rideTargets] = await Promise.all([
    walkOrNull(deps, origin.location, rides[0].points[0]),
    walkOrNull(deps, arrivalStart(venue, rides[rides.length - 1]), venue.location),
    resolveRides(deps, rides, now),
  ]);
  const enNames = rawEn === null ? null : pairTransitNames(rawKo, rawEn);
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
  const tryWalkOnly = shouldTryWalkOnly(origin.location, venue.location);

  const [rawKo, rawEn, walkOnly] = await Promise.all([
    deps.fetchTransit(origin.location, venue.location),
    orNull(deps.fetchTransit(origin.location, venue.location, "en")),
    tryWalkOnly ? walkOrNull(deps, origin.location, venue.location) : Promise.resolve(null),
  ]);

  const transit = parseTransit(rawKo);
  const transitRoute = transit ? await buildTransitRoute(input, transit, rawKo, rawEn, deps) : null;
  if (walkOnly && preferWalkOnly(walkOnly, transit?.totalSec ?? null)) {
    return buildWalkRoute({ origin, venue, walk: walkOnly, now, providerName: PROVIDER_NAME });
  }
  if (!transitRoute) throw new RouteNotFoundError();
  return transitRoute;
}
