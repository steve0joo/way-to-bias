import type { NoticePage } from "@/lib/notice/client";
import type { Citation, OfficialNotice, Venue, XPost } from "@/types/contracts";

export type Ref = { kind: Citation["kind"]; id: string; texts: string[]; createdAt?: string; url?: string };

const present = (xs: (string | undefined)[]) => xs.filter((x): x is string => Boolean(x));

export const NOTICE_REF_ID = "notice";

export function buildRefs(
  venue: Venue,
  posts: XPost[],
  notice?: NoticePage,
  officialNotices: OfficialNotice[] = [],
  noticeBodies: Record<string, string> = {},
): Map<string, Ref> {
  const refs = new Map<string, Ref>();
  const add = (r: Ref) => refs.set(`${r.kind}:${r.id}`, r);

  for (const f of venue.facilities) {
    add({
      kind: "venue",
      id: f.id,
      texts: present([f.name.ko, f.name.en, f.where.ko, f.where.en, f.hoursEn, f.notesEn]),
      url: f.source.url,
    });
  }
  for (const e of venue.events) {
    add({ kind: "venue", id: e.id, texts: [e.artist, e.title.ko, e.title.en, ...e.dates], url: e.source.url });
    for (const g of e.goods) {
      add({
        kind: "venue",
        id: g.id,
        texts: present([g.name.ko, g.name.en, g.priceKrw?.toString(), g.notesEn]),
        url: e.source.url,
      });
    }
  }
  for (const p of posts) add({ kind: "x_post", id: p.id, createdAt: p.createdAt, texts: [p.text], url: p.url });
  if (notice?.text) add({ kind: "notice_page", id: NOTICE_REF_ID, texts: [notice.text], url: notice.url });
  for (const n of officialNotices) add({ kind: "official_notice", id: n.id, texts: present([n.title, ...n.quotes, noticeBodies[n.id]]), url: n.url });
  return refs;
}

export function findRef(refs: Map<string, Ref>, kind: Citation["kind"], id: string): Ref | undefined {
  return refs.get(`${kind}:${id}`);
}
