import { apiErrorResponse } from "@/lib/http/apiError";
import { LlmError } from "@/lib/llm/claude";
import { serveMock } from "@/lib/mock/serveMock";
import { fetchNotice, isAllowedNoticeUrl, NoticeError, UNSUPPORTED_TICKET_SITE } from "@/lib/notice/client";
import { readPoster, readTicketPage } from "@/lib/poster/readPoster";
import { VENUES } from "@/lib/venues";
import matched from "@/mocks/poster.matched.json";
import needsConfirmation from "@/mocks/poster.needs_confirmation.json";
import unreadable from "@/mocks/poster.unreadable.json";
import unsupportedVenue from "@/mocks/poster.unsupported_venue.json";
import type { ImageInput } from "@/types/contracts";

export const maxDuration = 30;

const MEDIA_TYPES: ImageInput["mediaType"][] = ["image/jpeg", "image/png", "image/webp"];
const MAX_BASE64_CHARS = 6 * 1024 * 1024;

export async function POST(req: Request) {
  return (
    serveMock(req, {
      default: matched,
      needs_confirmation: needsConfirmation,
      unsupported_venue: unsupportedVenue,
      unreadable,
    }) ?? readPosterResponse(req)
  );
}

async function readPosterResponse(req: Request): Promise<Response> {
  const body: unknown = await req.json().catch(() => null);
  const link = (body as { noticeUrl?: unknown } | null)?.noticeUrl;
  if (link !== undefined) return readTicketResponse(body, link);
  const image = parseImage(body);
  if (typeof image === "string") return apiErrorResponse("BAD_INPUT", image);

  try {
    return Response.json(await readPoster(image, VENUES));
  } catch (e) {
    if (e instanceof LlmError) return apiErrorResponse(e.code, "Couldn't read the poster right now.", { retryable: e.retryable });
    return apiErrorResponse("INTERNAL", "Something went wrong. Please try again.", { retryable: true });
  }
}

function parseImage(body: unknown): ImageInput | string {
  const b = (body ?? {}) as Partial<ImageInput>;
  if (typeof b.imageBase64 !== "string" || !b.imageBase64 || !MEDIA_TYPES.includes(b.mediaType as ImageInput["mediaType"])) {
    return "Please use a JPG or PNG photo.";
  }
  if (b.imageBase64.length > MAX_BASE64_CHARS) return "Please use a smaller photo.";
  return { imageBase64: b.imageBase64, mediaType: b.mediaType as ImageInput["mediaType"] };
}

async function readTicketResponse(body: unknown, link: unknown): Promise<Response> {
  const url = typeof link === "string" ? link.trim() : "";
  if ("imageBase64" in (body as object)) return apiErrorResponse("BAD_INPUT", "Send a poster photo or a ticket link, not both.");
  if (!isAllowedNoticeUrl(url)) return apiErrorResponse("BAD_INPUT", UNSUPPORTED_TICKET_SITE);

  let page;
  try {
    page = await fetchNotice(url, { wholePage: true });
  } catch (e) {
    const retryable = e instanceof NoticeError ? e.retryable : true;
    const code = e instanceof NoticeError && e.code === "UPSTREAM_TIMEOUT" ? "UPSTREAM_TIMEOUT" : "UPSTREAM_ERROR";
    return apiErrorResponse(code, "Couldn't open the ticket page.", { retryable });
  }

  try {
    return Response.json(await readTicketPage(page, VENUES));
  } catch (e) {
    if (e instanceof LlmError) return apiErrorResponse(e.code, "Couldn't read the ticket page right now.", { retryable: e.retryable });
    return apiErrorResponse("INTERNAL", "Something went wrong. Please try again.", { retryable: true });
  }
}
