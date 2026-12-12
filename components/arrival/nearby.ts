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
  const names: Record<string, { en: string; ko: string }> = {
    restroom: { en: "restroom", ko: "화장실" }, locker: { en: "locker", ko: "물품보관함" },
    info_desk: { en: "information desk", ko: "안내센터" }, entrance: { en: "entrance", ko: "입구" },
    ticket_box: { en: "ticket pickup point", ko: "티켓 수령처" }, goods_booth: { en: "goods booth", ko: "굿즈 부스" },
    fanclub_booth: { en: "fan club booth", ko: "팬클럽 부스" },
  };
  const name = names[kind] ?? { en: "facility", ko: "안내 시설" };
  const plural = name.en.endsWith("s") ? name.en : `${name.en}s`;
  const heading = candidates.length === 0 ? `I couldn't find a mapped ${name.en} at this venue.` :
    !fix ? `I can't tell which ${name.en} is closest without your location. Here are the venue's listed locations:` :
    map.status === "rejected" ? `Here are the venue's listed ${plural}. I can't confirm which is closest right now.` :
    ranked.length > 1 ? `Closest mapped ${plural} (approximate):` :
    `Here is the mapped ${name.en} location:`;
  const lines = candidates.slice(0,4).map(({ f, pin, building }) =>
    `${f.name.en}: ${f.where.en}${building ? " (shown at building level)" : pin && fix ? ` — ${fromHere(fix.position, pin.location)}` : ""}`);
  const citations = candidates.slice(0,4).map(({ f }): Citation => ({ kind: "venue", refId: f.id, quote: f.where.en, url: f.source.url }));
  return {
    text: [heading, ...lines].join("\n"), citations,
    staffPhrase: { ko: `여기에서 가장 가까운 ${name.ko} 위치를 알려 주실 수 있나요?`, en: `Where is the nearest ${name.en}?` },
  };
}
