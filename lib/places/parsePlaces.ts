import type { Place, PlaceSearchResult } from "@/types/contracts";

const MAX_PLACES = 5;

function toPlace(doc: unknown): Place | null {
  if (typeof doc !== "object" || doc === null) return null;
  const { id, place_name: name, x, y } = doc as Record<string, unknown>;
  if (typeof id !== "string" || typeof name !== "string" || name === "") return null;
  if (typeof x !== "string" || typeof y !== "string" || x === "" || y === "") return null;
  const lng = Number(x);
  const lat = Number(y);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  // 카카오는 한국어 이름만 준다. 영문 이름을 지어내지 않고 label에도 한국어 이름을 넣는다.
  return { id: `kakao-${id}`, label: name, labelKo: name, location: { lat, lng } };
}

/** 카카오 키워드 검색 응답 → 출발지 후보. 카카오가 준 순서대로 최대 5개. */
export function parsePlaces(query: string, raw: unknown): PlaceSearchResult {
  const documents =
    typeof raw === "object" && raw !== null && "documents" in raw && Array.isArray(raw.documents) ? raw.documents : [];
  const places = documents
    .map(toPlace)
    .filter((place): place is Place => place !== null)
    .slice(0, MAX_PLACES);
  return { query, places };
}
