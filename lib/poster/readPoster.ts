import { callClaudeJson, type CallClaudeJsonArgs } from "@/lib/llm/claude";
import type { NoticePage } from "@/lib/notice/client";
import type { ImageInput, PosterReadResult } from "@/types/contracts";
import { matchVenue, type VenueAliases } from "./matchVenue";
import { POSTER_SCHEMA, POSTER_SYSTEM, POSTER_USER_TEXT, TICKET_SYSTEM, type PosterTranscript } from "./prompt";

type Caller = <T>(args: CallClaudeJsonArgs) => Promise<T>;
type VenueList = (VenueAliases & { name: { en: string } })[];
type Source = "poster" | "ticket";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export async function readPoster(
  image: ImageInput,
  venues: VenueList,
  call: Caller = callClaudeJson,
): Promise<PosterReadResult> {
  const t = await call<PosterTranscript>({
    system: POSTER_SYSTEM,
    content: [
      { type: "image", base64: image.imageBase64, mediaType: image.mediaType },
      { type: "text", text: POSTER_USER_TEXT },
    ],
    schema: POSTER_SCHEMA as unknown as Record<string, unknown>,
    effort: "low",
  });
  return toResult(t, venues, "poster");
}

export async function readTicketPage(page: NoticePage, venues: VenueList, call: Caller = callClaudeJson): Promise<PosterReadResult> {
  const t = await call<PosterTranscript>({
    system: TICKET_SYSTEM,
    content: [{ type: "text", text: `Ticket page text (JSON string):\n${JSON.stringify(page.text)}` }],
    schema: POSTER_SCHEMA as unknown as Record<string, unknown>,
    effort: "low",
  });
  const result = toResult(t, venues, "ticket");
  return page.posterImageUrl ? { ...result, posterImageUrl: page.posterImageUrl } : result;
}

function toResult(t: PosterTranscript, venues: VenueList, source: Source): PosterReadResult {
  const venueText = clean(t.venueText);
  const artist = clean(t.artist);
  const match = matchVenue(venueText, venues);
  const nameOf = (id: string) => venues.find((v) => v.id === id)?.name.en ?? id;

  return {
    status: match.status,
    venueId: match.venueId,
    candidates: match.candidates,
    extracted: {
      artist,
      eventTitle: clean(t.eventTitle),
      dates: (t.dates ?? []).filter((d) => ISO_DATE.test(d)),
      venueText,
    },
    evidenceEn: evidence(source, match.status, venueText, match.venueId ? nameOf(match.venueId) : null, match.candidates.map(nameOf)),
    ignoredInstructions: (t.instructions ?? []).map((s) => s.trim()).filter(Boolean),
    suggestedAccountQuery: artist,
  };
}

function clean(s: string | null | undefined): string | null {
  const v = s?.trim();
  return v ? v : null;
}

function evidence(
  source: Source,
  status: PosterReadResult["status"],
  venueText: string | null,
  matched: string | null,
  candidates: string[],
): string {
  const says = source === "poster" ? "The poster says" : "The ticket page says";
  switch (status) {
    case "matched":
      return `${says} "${venueText}", which matches the registered venue ${matched}.`;
    case "needs_confirmation":
      return `${says} "${venueText}", which could mean ${candidates.join(" or ")}. Please confirm.`;
    case "unsupported_venue":
      return `${says} "${venueText}", which is not one of the supported venues.`;
    default:
      return source === "poster" ? "Could not read a venue name on the poster." : "Couldn't find the venue on this page.";
  }
}
