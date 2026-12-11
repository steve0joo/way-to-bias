import type { LatLng } from "@/types/contracts";

const EARTH_RADIUS_M = 6371000;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function toDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

export function distanceM(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function bearingDeg(a: LatLng, b: LatLng): number {
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const dLng = toRad(b.lng - a.lng);
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

export function pointAlong(
  path: LatLng[],
  from: number,
  to: number,
  fraction: number,
): { position: LatLng; headingDeg: number | null } {
  if (from === to) return { position: path[from], headingDeg: null };
  const lengths: number[] = [];
  for (let i = from; i < to; i++) lengths.push(distanceM(path[i], path[i + 1]));
  const total = lengths.reduce((sum, d) => sum + d, 0);
  if (total === 0) return { position: path[from], headingDeg: null };
  const clamped = Math.min(1, Math.max(0, fraction));
  if (clamped === 0) return { position: path[from], headingDeg: bearingDeg(path[from], path[from + 1]) };
  if (clamped === 1) return { position: path[to], headingDeg: bearingDeg(path[to - 1], path[to]) };
  let remaining = clamped * total;
  for (let k = 0; k < lengths.length; k++) {
    const start = path[from + k];
    const end = path[from + k + 1];
    if (remaining <= lengths[k] || k === lengths.length - 1) {
      const t = lengths[k] === 0 ? 0 : Math.min(1, remaining / lengths[k]);
      return {
        position: { lat: start.lat + (end.lat - start.lat) * t, lng: start.lng + (end.lng - start.lng) * t },
        headingDeg: bearingDeg(start, end),
      };
    }
    remaining -= lengths[k];
  }
  return { position: path[to], headingDeg: bearingDeg(path[to - 1], path[to]) };
}
