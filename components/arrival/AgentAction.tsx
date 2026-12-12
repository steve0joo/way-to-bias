"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { getCurrentFix } from "@/lib/geo/position";
import { fetchApi } from "@/lib/http/fetchApi";
import type { Origin, Place, PlaceSearchResult, Route, Venue } from "@/types/contracts";
import { nearby as findNearby } from "./nearby";
import { Evidence } from "./Evidence";

export function NearbyAnswer({ venue, kind, onShowOnMap }: { venue: Venue; kind: string; onShowOnMap(facilityId: string): void }) {
  const [result, setResult] = useState<Awaited<ReturnType<typeof findNearby>> | null>(null);
  useEffect(() => {
    let active = true;
    void findNearby(venue, kind || "other").then((value) => { if (active) setResult(value); });
    return () => { active = false; };
  }, [venue, kind]);

  if (!result) return <p role="status" className="text-body-sm text-on-surface-variant">Checking mapped facilities…</p>;
  return (
    <div className="flex flex-col gap-gutter-sm">
      <p className="whitespace-pre-line text-body-md text-on-surface">{result.text}</p>
      {result.citations.map((citation) => (
        <Evidence key={`${citation.kind}:${citation.refId}`} citation={citation} venue={venue} onShowOnMap={onShowOnMap} />
      ))}
    </div>
  );
}

export function RouteToPlace({ venue, query, onRoute }: { venue: Venue; query: string; onRoute?(origin: Origin, route: Route): void }) {
  const [result, setResult] = useState<PlaceSearchResult | null>(null);
  const [failed, setFailed] = useState(false);
  const [routing, setRouting] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    setResult(null);
    setFailed(false);
    void fetchApi<PlaceSearchResult>(`/api/places?${new URLSearchParams({ q: query })}`).then(
      (value) => { if (active) setResult(value); },
      () => { if (active) setFailed(true); },
    );
    return () => { active = false; };
  }, [query]);

  async function chooseDestination(place: Place) {
    setRouting(true);
    setRouteError(null);
    const fix = await getCurrentFix().catch(() => null);
    const origin: Origin = fix
      ? { label: "My location", location: fix.position, source: "gps" }
      : { label: venue.name.en, location: venue.location, source: "preset" };
    try {
      const route = await fetchApi<Route>("/api/directions", {
        method: "POST",
        body: { origin, venueId: venue.id, destination: place },
      });
      onRoute?.(origin, route);
    } catch {
      setRouteError("I couldn't build that route. Choose another result or try again.");
      setRouting(false);
    }
  }

  if (failed) return <p className="text-body-sm text-on-surface-variant">I couldn&apos;t find that place. Try another station or address.</p>;
  if (!result) return <p role="status" className="text-body-sm text-on-surface-variant">Finding {query}…</p>;
  if (!result.places.length) return <p className="text-body-sm text-on-surface-variant">No matching place found for {query}.</p>;

  return (
    <div className="flex flex-col gap-gutter-xs">
      {result.places.map((place) => (
        <Button key={place.id} variant="secondary" disabled={routing} onClick={() => void chooseDestination(place)}>
          {routing ? "Building route…" : `Route to ${place.label}${place.labelKo !== place.label ? ` (${place.labelKo})` : ""}`}
        </Button>
      ))}
      {routeError && <p role="alert" className="text-body-sm text-on-surface-variant">{routeError}</p>}
    </div>
  );
}
