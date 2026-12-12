import { fetchApi } from "@/lib/http/fetchApi";
import { concertKey } from "@/lib/venues/concert";
import type { NoticeCategory, NoticesRequest, NoticesResponse, OfficialNotice } from "@/types/contracts";

export const NOTICE_CATEGORY_LABEL: Record<NoticeCategory, string> = {
  entry: "Entry",
  ticket: "Tickets",
  md: "MD",
  schedule: "Schedule",
  facility: "Venue info",
  other: "Notice",
};

type Fetcher = <T>(path: string, init: { method: "POST"; body: unknown }) => Promise<T>;

export const noticesKey = (key: string) => `choiae.notices.v2:${key}`;

export function savedNotices(key: string): OfficialNotice[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(noticesKey(key)) ?? "[]");
    return Array.isArray(parsed) ? (parsed as OfficialNotice[]) : [];
  } catch {
    return [];
  }
}

export function saveNotices(key: string, notices: OfficialNotice[]): void {
  localStorage.setItem(noticesKey(key), JSON.stringify(notices));
}

export const pendingNoticesKey = (key: string) => `choiae.notices.pending.v2:${key}`;

const pending = new Map<string, Promise<OfficialNotice[]>>();
let requestCount = 0;

export function pendingNotices(key: string) {
  return pending.get(key);
}

export function resetNotices() {
  pending.clear();
}

export function requestNotices(req: NoticesRequest, fetcher: Fetcher = fetchApi): Promise<OfficialNotice[]> {
  const key = concertKey(req);
  const existing = pending.get(key);
  if (existing) return existing;
  const ticket = `${Date.now()}-${++requestCount}`;
  localStorage.setItem(pendingNoticesKey(key), ticket);
  const request = fetcher<NoticesResponse>("/api/notices", { method: "POST", body: req })
    .then((res) => {
      const notices = Array.isArray(res?.notices) ? res.notices : [];
      if (localStorage.getItem(pendingNoticesKey(key)) === ticket) {
        saveNotices(key, notices);
        localStorage.removeItem(pendingNoticesKey(key));
      }
      return notices;
    })
    .finally(() => {
      if (pending.get(key) === request) pending.delete(key);
    });
  pending.set(key, request);
  return request;
}
