import type { LatLng, Origin, Route, RouteStep, Venue } from "@/types/contracts";
import { arriveStep, PathBuilder, venueWalkStep } from "./buildSteps";
import type { ParsedWalk } from "./parseKakao";

export const WALK_ONLY_MAX_STRAIGHT_M = 1000;

const EARTH_RADIUS_M = 6371000;

const toRad = (deg: number) => (deg * Math.PI) / 180;

export function straightDistanceM(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function shouldTryWalkOnly(origin: LatLng, venue: LatLng): boolean {
  return straightDistanceM(origin, venue) <= WALK_ONLY_MAX_STRAIGHT_M;
}

export function preferWalkOnly(walk: ParsedWalk | null, fastestTransitSec: number | null): boolean {
  if (walk === null) return false;
  if (fastestTransitSec === null) return true;
  return walk.durationSec <= fastestTransitSec;
}

export function buildWalkRoute(input: {
  origin: Origin;
  venue: Venue;
  walk: ParsedWalk;
  now: string;
  providerName: string;
}): Route {
  const { origin, venue, walk, now, providerName } = input;
  const pb = new PathBuilder();
  pb.append([origin.location]);
  pb.append(walk.points);
  const lastIndex = pb.path.length - 1;

  const minutes = Math.max(1, Math.round(walk.durationSec / 60));
  const meters = Math.round(walk.distanceM / 10) * 10;
  const drafts = [
    venueWalkStep(venue, lastIndex, `Walk about ${minutes} min (${meters} m) to ${venue.name.en}.`),
    arriveStep(venue, lastIndex),
  ];
  const steps: RouteStep[] = drafts.map((d, index) => ({ id: `s${String(index).padStart(2, "0")}`, index, ...d }));

  return {
    id: `route-${venue.id}-walk-${now}`,
    venueId: venue.id,
    origin,
    createdAt: now,
    summary: { totalMinutes: minutes, transfers: 0, walkMeters: walk.distanceM, lines: [], mode: "walk" },
    path: pb.path,
    steps,
    provider: { name: providerName, fetchedAt: now },
  };
}
