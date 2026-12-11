import type { Place, PlaceSearchResult } from "@/types/contracts";

const MAX_PLACES = 5;

function documentsOf(raw: unknown): unknown[] {
  return typeof raw === "object" && raw !== null && "documents" in raw && Array.isArray(raw.documents)
    ? raw.documents
    : [];
}

function englishNamesById(rawEn: unknown): Map<string, string> {
  const names = new Map<string, string>();
  for (const doc of documentsOf(rawEn)) {
    if (typeof doc !== "object" || doc === null) continue;
    const { id, place_name: name } = doc as Record<string, unknown>;
    if (typeof id === "string" && typeof name === "string" && name !== "" && !names.has(id)) names.set(id, name);
  }
  return names;
}

function toPlace(doc: unknown, englishNames: Map<string, string>): Place | null {
  if (typeof doc !== "object" || doc === null) return null;
  const { id, place_name: name, x, y } = doc as Record<string, unknown>;
  if (typeof id !== "string" || typeof name !== "string" || name === "") return null;
  if (typeof x !== "string" || typeof y !== "string" || x === "" || y === "") return null;
  const lng = Number(x);
  const lat = Number(y);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { id: `kakao-${id}`, label: englishNames.get(id) ?? name, labelKo: name, location: { lat, lng } };
}

export function parsePlaces(query: string, rawKo: unknown, rawEn?: unknown): PlaceSearchResult {
  const englishNames = englishNamesById(rawEn);
  const places = documentsOf(rawKo)
    .map((doc) => toPlace(doc, englishNames))
    .filter((place): place is Place => place !== null)
    .slice(0, MAX_PLACES);
  return { query, places };
}
