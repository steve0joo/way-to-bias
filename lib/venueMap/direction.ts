import { bearingDeg, distanceM } from "@/lib/geo/geo";
import type { LatLng } from "@/types/contracts";

const POINTS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"] as const;
export const HERE_M = 20;

export function compass(deg: number): string {
  return POINTS[Math.round((((deg % 360) + 360) % 360) / 45) % 8];
}

export function fromHere(me: LatLng, to: LatLng): string {
  const m = distanceM(me, to);
  if (m < HERE_M) return "Within 20 m of the pin";
  const dist = m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`;
  return `About ${dist} · ${compass(bearingDeg(me, to))}`;
}
