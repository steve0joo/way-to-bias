import type { BusRef, LatLng, RouteMode } from "@/types/contracts";
import { stripParens } from "@/lib/sign/normalize";
import { exitFromGuidance } from "./exitFromGuidance";

export type ParsedRide = {
  kind: "ride";
  lineName: string;
  trainTypes: string[];
  stops: string[];
  points: LatLng[];
  distanceM: number;
  durationSec: number;
};

export type ParsedTransfer = {
  kind: "transfer";
  station: string;
  points: LatLng[];
  distanceM: number;
  durationSec: number;
};

export type ParsedFare = { min: number; max: number };

export type ParsedTransit = {
  totalSec: number;
  transfers: number;
  fare?: ParsedFare;
  segments: (ParsedRide | ParsedTransfer)[];
};

export type ParsedBus = {
  kind: "bus";
  buses: BusRef[];
  stops: string[];
  points: LatLng[];
  distanceM: number;
  durationSec: number;
};

export type ParsedLinkWalk = { kind: "link_walk"; points: LatLng[]; distanceM: number; durationSec: number };

export type ParsedSegment = ParsedRide | ParsedTransfer | ParsedBus | ParsedLinkWalk;

export type ParsedTransitRoute = {
  index: number;
  mode: Exclude<RouteMode, "walk">;
  totalSec: number;
  totalDistanceM: number;
  transfers: number;
  fare?: ParsedFare;
  segments: ParsedSegment[];
};

export type ParsedWalk = {
  distanceM: number;
  durationSec: number;
  points: LatLng[];
  guidance: string[];
  exitNo: string | null;
};

type Obj = Record<string, unknown>;

function isObj(v: unknown): v is Obj {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function num(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

function str(v: unknown): string | null {
  return typeof v === "string" ? v : null;
}

function objArray(v: unknown): Obj[] | null {
  return Array.isArray(v) && v.every(isObj) ? v : null;
}

function points(path: unknown): LatLng[] | null {
  if (!isObj(path) || !Array.isArray(path.points)) return null;
  const out: LatLng[] = [];
  for (const p of path.points) {
    if (!Array.isArray(p) || p.length < 2) return null;
    const lng = num(p[0]);
    const lat = num(p[1]);
    if (lng === null || lat === null) return null;
    out.push({ lat, lng });
  }
  return out;
}

function rawStopNames(stops: unknown): string[] | null {
  const list = objArray(stops);
  if (!list) return null;
  const names = list.map((s) => str(s.name));
  return names.every((n): n is string => n !== null) ? names : null;
}

function stopNames(stops: unknown): string[] | null {
  return rawStopNames(stops)?.map(stripParens) ?? null;
}

function stepType(step: unknown): string | null {
  return isObj(step) && isObj(step.properties) ? str(step.properties.type) : null;
}

function parseSegment(step: Obj): ParsedRide | ParsedTransfer | null {
  const props = step.properties;
  if (!isObj(props)) return null;
  const pts = points(step.path);
  const distanceM = num(props.distance);
  const durationSec = num(props.time);
  const stops = stopNames(props.stops);
  if (!pts || distanceM === null || durationSec === null || !stops || stops.length === 0) return null;

  if (props.type === "SUBWAY") {
    const vehicles = objArray(props.vehicles);
    if (!vehicles || vehicles.length === 0) return null;
    const lineName = str(vehicles[0].name);
    if (lineName === null) return null;
    const trainTypes = [
      ...new Set(vehicles.map((v) => str(v.type)).filter((t): t is string => t !== null)),
    ];
    return { kind: "ride", lineName, trainTypes, stops, points: pts, distanceM, durationSec };
  }
  if (props.type === "WALKING") {
    return { kind: "transfer", station: stops[0], points: pts, distanceM, durationSec };
  }
  return null;
}

function parseFare(fare: unknown): ParsedFare | null {
  if (!isObj(fare)) return null;
  const value = num(fare.value);
  if (value !== null) return { min: value, max: value };
  const min = num(fare.min);
  const max = num(fare.max);
  return min !== null && max !== null ? { min, max } : null;
}

export function parseTransit(raw: unknown): ParsedTransit | null {
  if (!isObj(raw) || raw.status !== "OK") return null;
  const routes = objArray(raw.routes);
  if (!routes) return null;

  const busFree = routes.filter((r) => {
    const steps = Array.isArray(r.steps) ? r.steps : null;
    return steps !== null && steps.length > 0 && !steps.some((s) => stepType(s) === "BUS");
  });
  const routeType = (r: Obj) => (isObj(r.properties) ? r.properties.type : undefined);
  const chosen =
    busFree.find((r) => routeType(r) === "SUBWAY") ??
    busFree.find((r) => routeType(r) === "BUS_AND_SUBWAY");
  if (!chosen || !isObj(chosen.properties)) return null;

  const totalSec = num(chosen.properties.totalTime);
  const transfers = num(chosen.properties.transfers);
  const steps = objArray(chosen.steps);
  if (totalSec === null || transfers === null || !steps) return null;

  const segments: (ParsedRide | ParsedTransfer)[] = [];
  for (const step of steps) {
    const seg = parseSegment(step);
    if (!seg) return null;
    segments.push(seg);
  }
  const fare = parseFare(chosen.properties.fare);
  return { totalSec, transfers, ...(fare ? { fare } : {}), segments };
}

function busRef(vehicle: Obj): BusRef | null {
  const name = str(vehicle.name);
  if (name === null) return null;
  const type = str(vehicle.type);
  return type === null ? { name } : { name, type };
}

function parseBus(step: Obj): ParsedBus | null {
  const props = step.properties;
  if (!isObj(props) || props.type !== "BUS") return null;
  const pts = points(step.path);
  const distanceM = num(props.distance);
  const durationSec = num(props.time);
  const stops = rawStopNames(props.stops);
  const vehicles = objArray(props.vehicles);
  if (!pts || distanceM === null || durationSec === null || !stops || stops.length < 2) return null;
  if (!vehicles || vehicles.length === 0) return null;
  const buses = vehicles.map(busRef);
  if (!buses.every((b): b is BusRef => b !== null)) return null;
  return { kind: "bus", buses, stops, points: pts, distanceM, durationSec };
}

function parseLinkWalk(step: Obj): ParsedLinkWalk | null {
  const props = step.properties;
  if (!isObj(props)) return null;
  const pts = points(step.path);
  const distanceM = num(props.distance);
  const durationSec = num(props.time);
  if (!pts || distanceM === null || durationSec === null) return null;
  return { kind: "link_walk", points: pts, distanceM, durationSec };
}

const ROUTE_MODES: Record<string, ParsedTransitRoute["mode"]> = {
  SUBWAY: "subway",
  BUS: "bus",
  BUS_AND_SUBWAY: "bus_and_subway",
};

function parseRouteSegments(steps: Obj[]): ParsedSegment[] | null {
  const types = steps.map(stepType);
  const segments: ParsedSegment[] = [];
  for (const [i, step] of steps.entries()) {
    let seg: ParsedSegment | null;
    if (types[i] === "WALKING") {
      if (i === 0 || i === steps.length - 1) continue;
      const betweenSubways = types[i - 1] === "SUBWAY" && types[i + 1] === "SUBWAY";
      seg = betweenSubways ? parseSegment(step) : parseLinkWalk(step);
    } else if (types[i] === "SUBWAY") {
      seg = parseSegment(step);
    } else {
      seg = parseBus(step);
    }
    if (!seg) return null;
    segments.push(seg);
  }
  return segments.length > 0 ? segments : null;
}

function parseTransitRoute(route: Obj, index: number): ParsedTransitRoute | null {
  if (!isObj(route.properties)) return null;
  const type = str(route.properties.type);
  const mode = type !== null && Object.hasOwn(ROUTE_MODES, type) ? ROUTE_MODES[type] : null;
  const totalSec = num(route.properties.totalTime);
  const totalDistanceM = num(route.properties.totalDistance);
  const transfers = num(route.properties.transfers);
  const steps = objArray(route.steps);
  if (mode === null || totalSec === null || totalDistanceM === null || transfers === null || !steps) return null;
  const segments = parseRouteSegments(steps);
  if (!segments) return null;
  const fare = parseFare(route.properties.fare);
  return { index, mode, totalSec, totalDistanceM, transfers, ...(fare ? { fare } : {}), segments };
}

export function parseTransitRoutes(raw: unknown): ParsedTransitRoute[] | null {
  if (!isObj(raw) || raw.status !== "OK") return null;
  const routes = objArray(raw.routes);
  if (!routes) return null;
  const parsed = routes.map((r, i) => parseTransitRoute(r, i)).filter((r): r is ParsedTransitRoute => r !== null);
  return parsed.length > 0 ? parsed : null;
}

export function parseWalk(raw: unknown): ParsedWalk | null {
  if (!isObj(raw) || raw.status !== "OK" || !isObj(raw.route)) return null;
  const { route } = raw;
  const legs = objArray(route.legs);
  if (!legs || legs.length === 0 || !isObj(route.properties)) return null;
  const distanceM = num(route.properties.totalDistance);
  const durationSec = num(route.properties.totalTime);
  if (distanceM === null || durationSec === null) return null;

  const pts: LatLng[] = [];
  const guidance: string[] = [];
  for (const leg of legs) {
    const steps = objArray(leg.steps);
    if (!steps) return null;
    for (const step of steps) {
      const stepPts = points(step.path);
      const text = isObj(step.properties) ? str(step.properties.guidance) : null;
      if (!stepPts || text === null) return null;
      pts.push(...stepPts);
      guidance.push(text);
    }
  }
  if (pts.length === 0) return null;

  const exitNo = guidance.map(exitFromGuidance).find((e) => e !== null) ?? null;
  return { distanceM, durationSec, points: pts, guidance, exitNo };
}
