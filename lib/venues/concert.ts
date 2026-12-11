import { parseNoticeUrl } from "@/lib/notices/verify";
import type { ConcertContext, PosterReadResult, Venue } from "@/types/contracts";

export function concertFromPoster(venueId: Venue["id"], poster?: PosterReadResult, noticeUrl?: string): ConcertContext {
  const info = poster?.extracted;
  return {
    venueId,
    ...(info?.artist && { artist: info.artist }),
    ...(info?.eventTitle && { eventTitle: info.eventTitle }),
    ...(info?.dates && { dates: info.dates }),
    ...(noticeUrl && { noticeUrl }),
  };
}

export function concertKey({ venueId, artist, eventTitle, dates, noticeUrl }: ConcertContext) {
  return JSON.stringify([venueId, artist, eventTitle, [...new Set(dates)].sort(), noticeUrl]);
}

export function readConcert(venueId: Venue["id"], body: Partial<ConcertContext>): ConcertContext {
  const text = (v: unknown) => typeof v === "string" ? v.trim().slice(0, 200) || undefined : undefined;
  return {
    venueId,
    artist: text(body.artist),
    eventTitle: text(body.eventTitle),
    dates: Array.isArray(body.dates) ? body.dates.filter((d) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d)).slice(0, 10) : [],
    noticeUrl: typeof body.noticeUrl === "string" ? body.noticeUrl.trim() || undefined : undefined,
  };
}

const normalize = (s: string) => s.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

export function matchingEventId(venue: Venue, concert: ConcertContext): string | undefined {
  if (venue.id !== concert.venueId) return undefined;
  const { artist, eventTitle, dates = [], noticeUrl } = concert;
  const product = noticeUrl && parseNoticeUrl(noticeUrl);
  const matches = venue.events.filter((event) => {
    if (artist && normalize(artist) !== normalize(event.artist)) return false;
    if (dates.some((date) => !event.dates.includes(date))) return false;
    const sourceProduct = parseNoticeUrl(event.source.url ?? "");
    if (product && sourceProduct?.startsWith("nol:")) return product === sourceProduct;
    if (noticeUrl && event.source.url === noticeUrl) return true;
    const title = eventTitle && normalize(eventTitle);
    const titles = [event.title.ko, event.title.en].map(normalize);
    if (title && titles.includes(title)) return true;
    if (title && !titles.some((t) => t.includes(title) || title.includes(t))) return false;
    return Boolean(artist && dates.length);
  });
  return matches.length === 1 ? matches[0].id : undefined;
}

export function venueForEvent(venue: Venue, eventId?: string): Venue {
  const events = venue.events.filter((event) => event.id === eventId);
  return {
    ...venue,
    events,
    facilities: venue.facilities.filter((f) => !f.eventSpecific || (events.length === 1 && f.eventId === eventId)),
  };
}
