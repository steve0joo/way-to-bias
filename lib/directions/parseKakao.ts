import type { LatLng } from "@/types/contracts";
import { stripParens } from "@/lib/sign/normalize";
import { exitFromGuidance } from "./exitFromGuidance";

export type ParsedRide = {
  kind: "ride";
  lineName: string; // vehicles[0].name. 예: "5호선"
  trainTypes: string[]; // vehicles[].type을 중복 없이. 예: ["일반"], ["급행"], ["일반", "급행"]
  stops: string[]; // 승차역부터 하차역까지. 괄호 부기를 뗀 이름
  points: LatLng[];
  distanceM: number;
  durationSec: number;
};

export type ParsedTransfer = {
  kind: "transfer";
  station: string; // 환승역. 괄호 부기를 뗀 이름
  points: LatLng[];
  distanceM: number;
  durationSec: number;
};

export type ParsedTransit = {
  totalSec: number; // routes[].properties.totalTime. 출발·도착 도보 시간을 이미 포함한다
  transfers: number;
  segments: (ParsedRide | ParsedTransfer)[];
};

export type ParsedWalk = {
  distanceM: number;
  durationSec: number;
  points: LatLng[]; // 모든 leg·step의 path.points를 순서대로 이은 것
  guidance: string[]; // 단계별 안내문 원문
  exitNo: string | null; // 안내문 중 처음 나오는 출구 번호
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

/** 카카오 path.points([경도, 위도][])를 LatLng[]로 바꾼다 */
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

function stopNames(stops: unknown): string[] | null {
  const list = objArray(stops);
  if (!list) return null;
  const names = list.map((s) => str(s.name));
  return names.every((n): n is string => n !== null) ? names.map(stripParens) : null;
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

/** 지하철만으로 가는 첫 경로를 고른다. 그런 경로가 없거나 status가 OK가 아니면 null */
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
  return { totalSec, transfers, segments };
}

/** status가 OK가 아니거나 경로가 없으면 null */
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
