"use client";

import { useEffect, useRef, useState } from "react";
import { KakaoMap } from "@/components/map/KakaoMap";
import { Button } from "@/components/ui/Button";
import { ChoiceItem, ChoiceItemActions, ChoiceItemContent, ChoiceItemDescription, ChoiceItemGroup, ChoiceItemMedia, ChoiceItemTitle } from "@/components/ui/ChoiceItem";
import { Separator } from "@/components/ui/Separator";
import { fetchApi } from "@/lib/http/fetchApi";
import { useGeolocation } from "@/lib/geo/position";
import { getVenue } from "@/lib/venues";
import { fromHere } from "@/lib/venueMap/direction";
import { routeSegments, type PathSegment } from "@/lib/geo/segments";
import type { FacilityKind, LatLng, Route, VenueId, VenueMapPin, VenueMapResult } from "@/types/contracts";

export type MapFocus = { facilityId: string; at: number };

export type VenueMapCardProps = { venueId: VenueId; eventId?: string; focus?: MapFocus };

type View = { kind: "loading" } | { kind: "error" } | { kind: "ready"; map: VenueMapResult };

type Walk = { facilityId: string; route: Route | null };

function useWalkTo(venueId: VenueId, target: VenueMapPin | undefined, me: LatLng | null): Walk | null {
  const [walk, setWalk] = useState<Walk | null>(null);
  const meRef = useRef(me);
  const targetRef = useRef(target);
  useEffect(() => {
    meRef.current = me;
    targetRef.current = target;
  });
  const targetId = target?.facilityId ?? null;
  const located = me !== null;
  useEffect(() => {
    const pin = targetRef.current;
    const from = meRef.current;
    if (!targetId || !located || !pin || !from) return;
    let active = true;
    fetchApi<Route>("/api/directions", {
      method: "POST",
      body: {
        origin: { label: "My location", location: from, source: "gps" },
        venueId,
        destination: { id: pin.facilityId, label: pin.name.en, labelKo: pin.name.ko, location: pin.location },
      },
    }).then(
      (route) => active && setWalk({ facilityId: pin.facilityId, route }),
      () => active && setWalk({ facilityId: pin.facilityId, route: null }),
    );
    return () => {
      active = false;
    };
  }, [venueId, targetId, located]);
  return walk && walk.facilityId === targetId ? walk : null;
}

const KIND_LABEL: Record<FacilityKind, string> = {
  restroom: "Restroom",
  fanclub_booth: "Fan club booth",
  goods_booth: "MD booth",
  locker: "Lockers",
  ticket_box: "Ticket box",
  entrance: "Entrance",
  info_desk: "Info desk",
  other: "Place",
};

function venueMapUrl(venueId: VenueId, eventId?: string) {
  const params = new URLSearchParams({ venueId });
  if (eventId) params.set("eventId", eventId);
  return `/api/venue-map?${params}`;
}

export function VenueMapCard({ venueId, eventId, focus }: VenueMapCardProps) {
  const [view, setView] = useState<View>({ kind: "loading" });
  const [selected, setSelected] = useState<string | null>(focus?.facilityId ?? null);
  const [requested, setRequested] = useState<MapFocus | undefined>(focus);
  const { fix, error: geoError } = useGeolocation(true);

  useEffect(() => {
    let active = true;
    fetchApi<VenueMapResult>(venueMapUrl(venueId, eventId)).then(
      (map) => active && setView({ kind: "ready", map }),
      () => active && setView({ kind: "error" }),
    );
    return () => {
      active = false;
    };
  }, [venueId, eventId]);

  function retry() {
    setView({ kind: "loading" });
    fetchApi<VenueMapResult>(venueMapUrl(venueId, eventId)).then(
      (map) => setView({ kind: "ready", map }),
      () => setView({ kind: "error" }),
    );
  }

  if (focus && focus !== requested) {
    setRequested(focus);
    setSelected(focus.facilityId);
  }

  return (
    <div id="venue-map" className="flex flex-col gap-gutter-lg">
      {view.kind === "loading" && (
        <div className="flex aspect-square w-full items-center justify-center rounded-lg bg-surface-low">
          <p className="text-body-sm text-on-surface-variant">Loading the map…</p>
        </div>
      )}
      {view.kind === "error" && (
        <div className="flex items-center justify-between gap-gutter-sm rounded-lg bg-surface-low p-gutter-md">
          <p className="text-body-sm text-on-surface-variant">Couldn&apos;t load the venue map.</p>
          <Button variant="secondary" size="sm" onClick={retry}>
            Retry
          </Button>
        </div>
      )}
      {view.kind === "ready" && (
        <ReadyMap
          map={view.map}
          selected={selected}
          onSelect={setSelected}
          me={fix?.position ?? null}
          geoOff={geoError !== null}
          accuracyM={fix?.accuracyM ?? null}
        />
      )}
      <Separator />
      <OfficialMaps venueId={venueId} />
    </div>
  );
}

function groupPins(pins: VenueMapResult["pins"]) {
  const groups = new Map<string, VenueMapResult["pins"]>();
  for (const pin of pins) {
    const key = `${pin.location.lat},${pin.location.lng}`;
    const group = groups.get(key);
    if (group) group.push(pin);
    else groups.set(key, [pin]);
  }
  return [...groups.values()];
}

function CheckIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-gutter-lg" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12l5 5L20 7" />
    </svg>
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
  onSelect(id: string | null): void;
  me: { lat: number; lng: number } | null;
  accuracyM: number | null;
  geoOff: boolean;
}) {
  const venue = getVenue(map.venueId);
  const groups = groupPins(map.pins);
  const index = groups.findIndex((pins) => pins.some((p) => p.facilityId === selected));
  const target = groups[index]?.[0];
  const walk = useWalkTo(map.venueId, target, me);
  const segments: PathSegment[] = walk?.route
    ? routeSegments(walk.route)
    : me && target
      ? [{ path: [me, target.location], transit: false, lineColor: null }]
      : [];
  const anchors = groups.length > 0 ? groups.map(([pin]) => pin.location) : [map.center];
  const labels = groups.map((_, i) => String(i + 1));
  const facility = (id: string) => venue?.facilities.find((f) => f.id === id);
  const names = (pins: VenueMapResult["pins"]) => pins.map((p) => p.name.en).join(" · ");

  return (
    <div className="flex flex-col gap-gutter-md">
      <div className="flex min-h-touch items-center gap-gutter-sm">
        <div
          role="status"
          className={`flex min-h-touch flex-1 items-center gap-gutter-sm rounded-lg px-gutter-md text-body-sm ${target ? "bg-primary-container text-on-primary-container" : "bg-surface-low text-on-surface-variant"}`}
        >
          {target ? (
            <>
              <span className="flex size-section shrink-0 items-center justify-center rounded-full bg-primary text-label-md font-semibold text-on-primary">{index + 1}</span>
              <span className="min-w-0 flex-1 font-semibold">{names(groups[index])}</span>
              {me && <span className="shrink-0">{fromHere(me, target.location)}</span>}
            </>
          ) : (
            "Pick a place below to show it on the map."
          )}
        </div>
        {target && (
          <Button variant="secondary" size="sm" onClick={() => onSelect(null)}>
            Clear
          </Button>
        )}
      </div>

      <div className="aspect-square w-full overflow-hidden rounded-lg border border-outline-variant">
        <KakaoMap
          segments={segments}
          anchors={anchors}
          anchorLabels={groups.length > 0 ? labels : undefined}
          anchorNames={groups.length > 0 ? groups.map(names) : undefined}
          onAnchorClick={groups.length > 0 ? (i) => onSelect(i === index ? null : groups[i][0].facilityId) : undefined}
          currentAnchor={index}
          centerOn="anchor"
          me={me ? { position: me, accuracyM, headingDeg: null } : null}
        />
      </div>
      {!geoOff && (
        <p className="text-body-sm text-on-surface-variant">
          {me ? `You're the blue dot${accuracyM !== null ? ` · within ${Math.round(accuracyM)} m` : ""}` : "Finding your location…"}
        </p>
      )}
      {walk?.route && (
        <p className="text-body-sm font-semibold text-on-surface">
          About {walk.route.summary.totalMinutes} min walk · {walk.route.summary.walkMeters} m
        </p>
      )}
      {walk && !walk.route && <p className="text-body-sm text-on-surface-variant">Couldn&apos;t find a walking route. The line shows the direction.</p>}
      {selected && index < 0 && <p className="text-body-sm text-on-surface-variant">That place isn&apos;t on the map. Use the directions in the answer.</p>}
      {geoOff && <p className="text-body-sm text-on-surface-variant">Turn on location to see how far each place is.</p>}

      <section className="flex flex-col gap-gutter-sm">
        <h3 className="text-label-md font-semibold text-on-surface-variant">Places · {groups.length}</h3>
        <ChoiceItemGroup role="group" aria-label="Places">
          {groups.map((pins, i) => {
            const pin = pins[0];
            const chosen = i === index;
            const buildingOnly = pins.some((p) => {
              const query = facility(p.facilityId)?.mapQuery;
              return query && venue?.aliases.includes(query);
            });
            return (
              <ChoiceItem key={pin.facilityId} selected={chosen}>
                <button
                  type="button"
                  aria-pressed={chosen}
                  onClick={() => onSelect(chosen ? null : pin.facilityId)}
                  className="flex min-h-touch w-full items-start gap-gutter-md p-gutter-md text-left"
                >
                  <ChoiceItemMedia>{i + 1}</ChoiceItemMedia>
                  <ChoiceItemContent>
                    <ChoiceItemTitle>
                      <span>{names(pins)}</span>
                      {chosen && (
                        <span className="inline-flex items-center gap-gutter-xs rounded-full bg-primary-container px-gutter-sm text-label-md font-semibold text-on-primary-container">
                          <CheckIcon />
                          On map
                        </span>
                      )}
                    </ChoiceItemTitle>
                    {pins.map((p) => (
                      <ChoiceItemDescription key={p.facilityId}>
                        {pins.length > 1 && <span className="font-medium text-on-surface">{p.name.en}: </span>}
                        {facility(p.facilityId)?.where.en ?? KIND_LABEL[p.kind]}
                      </ChoiceItemDescription>
                    ))}
                    <p className="flex flex-wrap gap-x-gutter-sm text-label-md text-on-surface-variant">
                      {me && <span className="font-semibold text-on-surface">{fromHere(me, pin.location)}</span>}
                      <span>{buildingOnly ? "Pin: building only" : "Pin: nearby landmark"}</span>
                      <span lang="ko">{pin.placeName}</span>
                    </p>
                  </ChoiceItemContent>
                </button>
                {pin.placeUrl && (
                  <ChoiceItemActions>
                    <a href={pin.placeUrl} target="_blank" rel="noreferrer" className="flex min-h-touch items-center text-body-sm font-medium text-primary underline">
                      Open in Kakao Map
                    </a>
                  </ChoiceItemActions>
                )}
              </ChoiceItem>
            );
          })}
        </ChoiceItemGroup>
        <p className="text-body-sm text-on-surface-variant">
          {groups.length
            ? "Distances are to the map pins. For indoor spots, see the official maps below."
            : "Only the venue center is shown. Check the official maps for facilities."}
        </p>
      </section>
    </div>
  );
}

function OfficialMaps({ venueId }: { venueId: VenueId }) {
  const maps = getVenue(venueId)?.officialMaps ?? [];
  if (maps.length === 0) return null;
  return (
    <section aria-labelledby="official-maps" className="flex flex-col gap-gutter-sm">
      <h3 id="official-maps" className="text-label-md font-semibold text-on-surface-variant">Official maps</h3>
      <p className="text-body-sm text-on-surface-variant">For pickup points and entry lines, check these or ask staff.</p>
      <div className="flex flex-col gap-gutter-xs">
        {maps.map((m) => (
          <a
            key={m.url ?? m.label}
            href={m.url}
            target="_blank"
            rel="noreferrer"
            className="flex min-h-touch items-center justify-between gap-gutter-sm rounded-lg border border-outline-variant px-gutter-md text-body-sm font-medium text-primary"
          >
            {m.label}
            <span aria-hidden="true">↗</span>
          </a>
        ))}
      </div>
    </section>
  );
}
