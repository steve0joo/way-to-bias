import type { Venue, VenueId } from "@/types/contracts";
import gocheok from "@/data/venues/gocheok-sky-dome.json";
import kspo from "@/data/venues/kspo-dome.json";

/** 등록된 공연장 2곳. 데이터 원본은 data/venues/*.json (A 소유). 값을 고치면 lib/venues/venues.test.ts가 검사한다. */
export const VENUES: Venue[] = [kspo as Venue, gocheok as Venue];

export function getVenue(id: VenueId): Venue | undefined {
  return VENUES.find((v) => v.id === id);
}
