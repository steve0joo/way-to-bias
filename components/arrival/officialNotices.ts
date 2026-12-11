import { fetchApi } from "@/lib/http/fetchApi";
import type { NoticeCategory, NoticesRequest, NoticesResponse, OfficialNotice, VenueId } from "@/types/contracts";

export const NOTICE_CATEGORY_LABEL: Record<NoticeCategory, string> = {
  entry: "Entry",
  ticket: "Tickets",
  md: "MD",
  schedule: "Schedule",
  other: "Notice",
};

type Fetcher = <T>(path: string, init: { method: "POST"; body: unknown }) => Promise<T>;

export const noticesKey = (venueId: VenueId) => `choiae.notices.v1:${venueId}`;

export function savedNotices(venueId: VenueId): OfficialNotice[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(noticesKey(venueId)) ?? "[]");
    return Array.isArray(parsed) ? (parsed as OfficialNotice[]) : [];
  } catch {
    return [];
  }
}

export function saveNotices(venueId: VenueId, notices: OfficialNotice[]): void {
  localStorage.setItem(noticesKey(venueId), JSON.stringify(notices));
}

export async function requestNotices(req: NoticesRequest, fetcher: Fetcher = fetchApi): Promise<OfficialNotice[]> {
  const res = await fetcher<NoticesResponse>("/api/notices", { method: "POST", body: req });
  const notices = Array.isArray(res?.notices) ? res.notices : [];
  saveNotices(req.venueId, notices);
  return notices;
}
