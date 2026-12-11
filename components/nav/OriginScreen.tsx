"use client";

import { useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/Input";
import { getCurrentFix } from "@/lib/geo/position";
import { ApiRequestError, fetchApi } from "@/lib/http/fetchApi";
import type { ApiError, Origin, Place, PlaceSearchResult, Route, VenueId } from "@/types/contracts";

export type OriginScreenProps = {
  venueId: VenueId;
  onRoute(origin: Origin, route: Route): void;
};

type ApiErrorBody = ApiError["error"];

const PRESETS: Origin[] = [
  { label: "Myeongdong", location: { lat: 37.5609, lng: 126.9863 }, source: "preset" },
  { label: "Hongdae", location: { lat: 37.5563, lng: 126.9236 }, source: "preset" },
  { label: "Gangnam", location: { lat: 37.4979, lng: 127.0276 }, source: "preset" },
  { label: "Seoul Station", location: { lat: 37.5547, lng: 126.9707 }, source: "preset" },
  { label: "Gwanghwamun", location: { lat: 37.5726, lng: 126.9769 }, source: "preset" },
];

const UNEXPECTED: ApiErrorBody = {
  code: "INTERNAL",
  messageEn: "Something went wrong. Please try again.",
  retryable: true,
};

type RouteState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; origin: Origin; error: ApiErrorBody };

type SearchState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "done"; places: Place[] }
  | { status: "error"; query: string; error: ApiErrorBody };

function toErrorBody(e: unknown): ApiErrorBody {
  return e instanceof ApiRequestError ? e.error : UNEXPECTED;
}

export function OriginScreen({ venueId, onRoute }: OriginScreenProps) {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState<SearchState>({ status: "idle" });
  const [routeState, setRouteState] = useState<RouteState>({ status: "idle" });
  const [locationOff, setLocationOff] = useState(false);
  const busy = routeState.status === "loading";

  async function requestRoute(origin: Origin) {
    setRouteState({ status: "loading" });
    try {
      const route = await fetchApi<Route>("/api/directions", { method: "POST", body: { origin, venueId } });
      onRoute(origin, route);
    } catch (e) {
      setRouteState({ status: "error", origin, error: toErrorBody(e) });
    }
  }

  async function searchPlaces(q: string) {
    setSearch({ status: "loading" });
    try {
      const result = await fetchApi<PlaceSearchResult>(`/api/places?${new URLSearchParams({ q })}`);
      setSearch({ status: "done", places: result.places });
    } catch (e) {
      setSearch({ status: "error", query: q, error: toErrorBody(e) });
    }
  }

  function submitSearch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const q = query.trim();
    if (q) void searchPlaces(q);
  }

  async function startFromMyLocation() {
    setLocationOff(false);
    const fix = await getCurrentFix().catch(() => null);
    if (!fix) {
      setLocationOff(true);
      return;
    }
    await requestRoute({ label: "My location", location: fix.position, source: "gps" });
  }

  return (
    <div className="flex flex-col gap-section">
      <h1 className="text-title-lg text-on-surface">Where are you starting?</h1>

      <Button onClick={() => void startFromMyLocation()} disabled={busy}>Use my location</Button>
      {locationOff && <Alert title="Location is off. Search a place instead." />}

      <form onSubmit={submitSearch} className="flex items-end gap-gutter-sm">
        <div className="flex-1">
          <Input label="Search a place" value={query} onChange={setQuery} type="search" enterKeyHint="search" />
        </div>
        <Button type="submit" variant="secondary" disabled={search.status === "loading"}>Search</Button>
      </form>

      {search.status === "done" && search.places.length === 0 && (
        <p className="text-body-md text-on-surface-variant">No places found. Try another name.</p>
      )}
      {search.status === "done" && search.places.length > 0 && (
        <ul className="flex flex-col gap-gutter-sm">
          {search.places.map((place) => (
            <li key={place.id}>
              <Button
                variant="ghost"
                className="w-full text-left"
                disabled={busy}
                onClick={() => void requestRoute({ label: place.label, location: place.location, source: "search" })}
              >
                <span className="block">{place.label}</span>
                {place.labelKo !== place.label && (
                  <span lang="ko" className="block text-body-sm text-on-surface-variant">{place.labelKo}</span>
                )}
              </Button>
            </li>
          ))}
        </ul>
      )}
      {search.status === "error" && (
        <ErrorState message={search.error.messageEn} staffPhrase={search.error.staffPhrase} onRetry={() => void searchPlaces(search.query)} />
      )}

      <div role="group" aria-label="Popular starts" className="flex flex-wrap gap-gutter-sm">
        {PRESETS.map((origin) => (
          <Button key={origin.label} variant="secondary" disabled={busy} onClick={() => void requestRoute(origin)}>
            {origin.label}
          </Button>
        ))}
      </div>

      {busy && <p role="status" className="text-body-md text-on-surface-variant">Finding a subway route…</p>}
      {routeState.status === "error" && (
        <ErrorState
          message={routeState.error.messageEn}
          staffPhrase={routeState.error.staffPhrase}
          onRetry={() => void requestRoute(routeState.origin)}
        />
      )}
    </div>
  );
}
