import { distanceM } from "@/lib/geo/geo";
import { getCurrentFix } from "@/lib/geo/position";
import { fetchApi } from "@/lib/http/fetchApi";
import { fromHere } from "@/lib/venueMap/direction";
import type { Citation, KoText, Venue, VenueMapResult } from "@/types/contracts";

export async function nearby(venue: Venue, kind: string): Promise<{ text: string; citations: Citation[]; staffPhrase?: KoText }> {
  const params = new URLSearchParams({ venueId: venue.id });
  const event = venue.events.length === 1 && venue.events.find(e => e.id);
  if (event) params.set("eventId", event.id);
  const [gps, map] = await Promise.allSettled([getCurrentFix(), fetchApi<VenueMapResult>("/api/venue-map?" + params)]);
  const fix = gps.status === "fulfilled" ? gps.value : undefined;
  const pins = map.status === "fulfilled" ? map.value.pins : [];
  const candidates = venue.facilities.filter(f => f.kind === kind).map(f => {
    const pin = pins.find(p => p.facilityId === f.id);
    const building = f.mapQuery && venue.aliases.includes(f.mapQuery);
    const meters = fix && pin && !building ? distanceM(fix.position, pin.location) : Infinity;
    return { f, pin, meters, building };
  }).sort((a,b) => a.meters - b.meters);
  const ranked = candidates.filter(c => Number.isFinite(c.meters));
  const heading = !fix ? "GPS unavailable. I can't compare distances." :
    map.status === "rejected" ? "Map unavailable. I can't compare distances." :
    ranked.length > 1 ? "Mapped landmarks by straight-line distance (GPS ±" + Math.round(fix.accuracyM) + " m)." :
    "Too few distinct locations to confirm the nearest facility.";
  const lines = candidates.slice(0,4).map(({ f, pin, building }) =>
    f.name.en + " · " + (building ? "Building only · " : pin && fix ? fromHere(fix.position, pin.location) + " to the landmark · " : "") + f.where.en);
  const citations = candidates.slice(0,4).map(({ f }): Citation => ({ kind: "venue", refId: f.id, quote: f.where.en, url: f.source.url }));
  const name = ({ restroom:"화장실", locker:"물품보관함", info_desk:"안내센터", entrance:"입구", ticket_box:"티켓 수령처", goods_booth:"굿즈 부스", fanclub_booth:"팬클럽 부스" } as Record<string,string>)[kind] ?? "안내센터";
  return {
    text: [heading, ...lines].join("\n"), citations,
    staffPhrase: { ko: "여기에서 가장 가까운 " + name + " 위치를 알려 주실 수 있나요?", en: "Where is the nearest " + kind.replaceAll("_"," ") + "?" },
  };
}
