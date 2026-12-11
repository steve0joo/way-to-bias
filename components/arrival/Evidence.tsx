import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { Citation, Venue } from "@/types/contracts";

export function Evidence({ citation: c, venue, onShowOnMap }: { citation: Citation; venue?: Venue; onShowOnMap?(facilityId: string): void }) {
  const source = c.kind === "venue" ? venueSource(venue, c.refId) : null;
  const onMap = c.kind === "venue" && Boolean(venue?.facilities.find((f) => f.id === c.refId)?.mapQuery);
  const label = EVIDENCE_LABEL[c.kind] ?? source?.name ?? "Venue info";
  return (
    <Card className="flex flex-col gap-gutter-xs bg-surface-high">
      <p className="text-label-md font-semibold text-on-surface-variant">{label}</p>
      <blockquote lang="ko" className="border-l-2 border-outline-variant pl-gutter-sm text-body-md">{c.quote}</blockquote>
      {source && <p className="text-body-sm text-on-surface-variant">{`${source.sourceLabel} · checked ${source.checkedAt}`}</p>}
      {c.url && (
        <a href={c.url} target="_blank" rel="noreferrer" className="text-body-sm font-semibold text-primary">
          {c.kind === "x_post" ? "Open on X" : c.kind === "official_notice" ? "Open notice" : "Open source"}
        </a>
      )}
      {onMap && onShowOnMap && (
        <Button variant="ghost" onClick={() => onShowOnMap(c.refId)}>
          Show on map
        </Button>
      )}
    </Card>
  );
}

const EVIDENCE_LABEL: Partial<Record<Citation["kind"], string>> = {
  x_post: "Official X post",
  notice_page: "Ticket page",
  official_notice: "Official notice",
};

function venueSource(venue: Venue | undefined, refId: string) {
  if (!venue) return null;
  const f = venue.facilities.find((x) => x.id === refId);
  if (f) return { name: f.name.en, sourceLabel: f.source.label, checkedAt: f.source.checkedAt };
  for (const e of venue.events) {
    if (e.id === refId) return { name: e.title.en, sourceLabel: e.source.label, checkedAt: e.source.checkedAt };
    const g = e.goods.find((x) => x.id === refId);
    if (g) return { name: g.name.en, sourceLabel: e.source.label, checkedAt: e.source.checkedAt };
  }
  return null;
}
