"use client";

import { useEffect, useState } from "react";
import { KakaoMap } from "@/components/map/KakaoMap";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { fetchApi } from "@/lib/http/fetchApi";
import { useGeolocation } from "@/lib/geo/position";
import { getVenue } from "@/lib/venues";
import { fromHere } from "@/lib/venueMap/direction";
import type { PathSegment } from "@/lib/geo/segments";
import type { VenueId, VenueMapResult } from "@/types/contracts";

export type MapFocus = { facilityId: string; at: number };

export type VenueMapCardProps = { venueId: VenueId; focus?: MapFocus };

type View = { kind: "closed" } | { kind: "loading" } | { kind: "error" } | { kind: "ready"; map: VenueMapResult };

export function VenueMapCard({ venueId, focus }: VenueMapCardProps) {
  const [view, setView] = useState<View>({ kind: "closed" });
  const [selected, setSelected] = useState<string | null>(null);
  const [requested, setRequested] = useState<MapFocus | undefined>(undefined);
  const open = view.kind !== "closed";
  const { fix, error: geoError } = useGeolocation(open);

  function load() {
    setView({ kind: "loading" });
    fetchApi<VenueMapResult>(`/api/venue-map?venueId=${venueId}`).then(
      (map) => setView({ kind: "ready", map }),
      () => setView({ kind: "error" }),
    );
  }

  if (focus && focus !== requested) {
    setRequested(focus);
    setSelected(focus.facilityId);
    if (view.kind === "closed" || view.kind === "error") load();
  }

  useEffect(() => {
    if (focus) document.getElementById("venue-map")?.scrollIntoView?.({ behavior: "smooth", block: "start" });
  }, [focus]);

  return (
    <Card id="venue-map" className="flex flex-col gap-gutter-md">
      <h2 className="text-title-md">Venue map</h2>
      <OfficialMaps venueId={venueId} />
      {view.kind === "closed" && (
        <Button variant="secondary" onClick={load}>
          Show venue map
        </Button>
      )}
      {view.kind === "loading" && <p className="text-body-sm text-on-surface-variant">Loading the map…</p>}
      {view.kind === "error" && (
        <div className="flex items-center justify-between gap-gutter-sm">
          <p className="text-body-sm text-on-surface-variant">Couldn&apos;t load the venue map.</p>
          <Button variant="secondary" onClick={load}>
            Retry
          </Button>
        </div>
      )}
      {view.kind === "ready" && (
        <ReadyMap map={view.map} selected={selected} onSelect={setSelected} me={fix?.position ?? null} geoOff={geoError !== null} accuracyM={fix?.accuracyM ?? null} />
      )}
    </Card>
  );
}

function ReadyMap({
  map,
  selected,
  onSelect,
  me,
  accuracyM,
  geoOff,
}: {
  map: VenueMapResult;
  selected: string | null;
  onSelect(id: string): void;
  me: { lat: number; lng: number } | null;
  accuracyM: number | null;
  geoOff: boolean;
}) {
  const index = map.pins.findIndex((p) => p.facilityId === selected);
  const current = index >= 0 ? index : 0;
  const target = map.pins[current];
  const segments: PathSegment[] = me && target && index >= 0 ? [{ path: [me, target.location], transit: false, lineColor: null }] : [];
  const anchors = map.pins.length > 0 ? map.pins.map((p) => p.location) : [map.center];

  return (
    <div className="flex flex-col gap-gutter-sm">
      <div className="aspect-square w-full overflow-hidden rounded-md">
        <KakaoMap segments={segments} anchors={anchors} currentAnchor={current} me={me ? { position: me, accuracyM, headingDeg: null } : null} />
      </div>
      {selected && index < 0 && <p className="text-body-sm text-on-surface-variant">That place isn&apos;t on the map. Use the directions in the answer.</p>}
      {geoOff && <p className="text-body-sm text-on-surface-variant">Turn on location to see how far each place is.</p>}
      <ul className="flex flex-col gap-gutter-xs">
        {map.pins.map((p, i) => (
          <li key={p.facilityId} className="flex flex-col">
            <button
              type="button"
              aria-pressed={i === index}
              onClick={() => onSelect(p.facilityId)}
              className={`flex items-center justify-between gap-gutter-sm rounded-md px-gutter-sm py-gutter-xs text-left ${i === index ? "bg-surface-high" : ""}`}
            >
              <span className="text-body-md font-semibold">{p.name.en}</span>
              {me && <span className="text-body-sm text-on-surface-variant">{fromHere(me, p.location)}</span>}
            </button>
            {p.placeUrl && (
              <a href={p.placeUrl} target="_blank" rel="noreferrer" className="px-gutter-sm text-body-sm font-semibold text-primary">
                Open in Kakao Map
              </a>
            )}
          </li>
        ))}
      </ul>
      <p className="text-body-sm text-on-surface-variant">Pins come from Kakao Map place search. Places inside the building show the building.</p>
    </div>
  );
}

function OfficialMaps({ venueId }: { venueId: VenueId }) {
  const maps = getVenue(venueId)?.officialMaps ?? [];
  if (maps.length === 0) return null;
  return (
    <ul className="flex flex-col gap-gutter-xs">
      {maps.map((m) => (
        <li key={m.url ?? m.label}>
          <a href={m.url} target="_blank" rel="noreferrer" className="text-body-sm font-semibold text-primary">
            {m.label}
          </a>
        </li>
      ))}
    </ul>
  );
}
