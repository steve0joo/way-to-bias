import { fetchOfficialNotice, type NoticePage } from "@/lib/notice/client";
import type { OfficialNotice } from "@/types/contracts";

export const MAX_BODIES = 5;

type Reader = (url: string) => Promise<NoticePage>;

export async function readNoticeBodies(notices: OfficialNotice[], read: Reader = (u) => fetchOfficialNotice(u)): Promise<Record<string, string>> {
  const picked = notices.slice(0, MAX_BODIES);
  const pages = await Promise.allSettled(picked.map((n) => read(n.url)));
  const bodies: Record<string, string> = {};
  pages.forEach((p, i) => {
    if (p.status === "fulfilled" && p.value.text) bodies[picked[i].id] = p.value.text;
  });
  return bodies;
}
