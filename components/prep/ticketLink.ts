import { isAllowedNoticeUrl } from "@/lib/notice/client";

export const UNSUPPORTED_TICKET_SITE = "This ticket site isn't supported yet.";
const NOT_A_LINK = "Paste the whole ticket page link.";

const SITE_NAMES: Record<string, string> = {
  "nol.yanolja.com": "NOL Ticket",
  "tickets.interpark.com": "Interpark",
  "ticket.interpark.com": "Interpark",
  "ticket.melon.com": "Melon Ticket",
};

export const SUPPORTED_TICKET_SITES = [...new Set(Object.values(SITE_NAMES))];

export function ticketSiteName(host: string): string | undefined {
  return SITE_NAMES[host];
}

export type TicketLinkCheck = { kind: "empty" } | { kind: "ok"; url: string } | { kind: "problem"; message: string };

const LINK_LIKE = /^(https?:\/\/)?[^\s/]+\.[^\s/]+\S*$/i;

export function checkTicketLink(raw: string): TicketLinkCheck {
  const text = raw.trim();
  if (!text) return { kind: "empty" };
  if (!LINK_LIKE.test(text)) return { kind: "problem", message: NOT_A_LINK };
  const url = text.replace(/^http:\/\//i, "https://").replace(/^(?!https:\/\/)/i, "https://");
  return isAllowedNoticeUrl(url) ? { kind: "ok", url } : { kind: "problem", message: UNSUPPORTED_TICKET_SITE };
}
