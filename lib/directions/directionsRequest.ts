import type { DirectionsRequest, KoText, LatLng, Origin, Venue, VenueId } from "@/types/contracts";

const VENUE_IDS: readonly VenueId[] = ["kspo-dome", "gocheok-sky-dome"];
const ORIGIN_SOURCES: readonly Origin["source"][] = ["gps", "search", "preset"];
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

type Fields = Record<string, unknown>;

function isFields(value: unknown): value is Fields {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[]): value is T {
  return allowed.includes(value as T);
}

function inRange(value: unknown, limit: number): value is number {
  return typeof value === "number" && Number.isFinite(value) && Math.abs(value) <= limit;
}

function parseLocation(value: unknown): LatLng | null {
  if (!isFields(value) || !inRange(value.lat, 90) || !inRange(value.lng, 180)) return null;
  return { lat: value.lat, lng: value.lng };
}

function parseOrigin(value: unknown): Origin | null {
  if (!isFields(value) || typeof value.label !== "string" || !oneOf(value.source, ORIGIN_SOURCES)) return null;
  const location = parseLocation(value.location);
  return location && { label: value.label, location, source: value.source };
}

function parseDestination(value: unknown): DirectionsRequest["destination"] | null {
  if (!isFields(value) || typeof value.id !== "string" || value.id.length > 200 ||
      typeof value.label !== "string" || value.label.trim() === "" || value.label.length > 120 ||
      typeof value.labelKo !== "string" || value.labelKo.trim() === "" || value.labelKo.length > 120) return null;
  const location = parseLocation(value.location);
  return location ? { id: value.id, label: value.label.trim(), labelKo: value.labelKo.trim(), location } : null;
}

export function parseDirectionsRequest(body: unknown): DirectionsRequest | null {
  if (!isFields(body) || !oneOf(body.venueId, VENUE_IDS)) return null;
  const origin = parseOrigin(body.origin);
  if (!origin) return null;
  if (body.destination === undefined) return { origin, venueId: body.venueId };
  const destination = parseDestination(body.destination);
  return destination ? { origin, venueId: body.venueId, destination } : null;
}

export function kstIso(date: Date): string {
  const shifted = new Date(Math.floor(date.getTime() / 1000) * 1000 + KST_OFFSET_MS);
  return `${shifted.toISOString().slice(0, 19)}+09:00`;
}

export function routeNotFoundPhrase(venue: Venue): KoText {
  return {
    ko: `${venue.name.ko} 가는 방법을 알려 주세요`,
    en: `Please tell me how to get to ${venue.name.en}.`,
  };
}
