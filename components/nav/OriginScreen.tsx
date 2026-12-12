"use client";

import { useId, useState, type FormEvent, type ReactNode } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { ScreenBand } from "@/components/ui/ScreenBand";
import { getCurrentFix } from "@/lib/geo/position";
import { ApiRequestError, fetchApi } from "@/lib/http/fetchApi";
import { getVenue } from "@/lib/venues";
import { shortVenueName } from "./routeSummary";
import type { ApiError, Origin, Place, PlaceSearchResult, Route, VenueId } from "@/types/contracts";

export type OriginScreenProps = {
  venueId: VenueId;
  onRoute(origin: Origin, route: Route): void;
  onBack(): void;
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
  | { status: "loading"; origin: Origin }
  | { status: "error"; origin: Origin; error: ApiErrorBody };

type SearchState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "done"; places: Place[] }
  | { status: "error"; query: string; error: ApiErrorBody };

function toErrorBody(e: unknown): ApiErrorBody {
  return e instanceof ApiRequestError ? e.error : UNEXPECTED;
}

export function OriginScreen({ venueId, onRoute, onBack }: OriginScreenProps) {
  const searchId = useId();
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState<SearchState>({ status: "idle" });
  const [routeState, setRouteState] = useState<RouteState>({ status: "idle" });
  const [locationOff, setLocationOff] = useState(false);
  const busy = routeState.status === "loading";

  async function requestRoute(origin: Origin) {
    setRouteState({ status: "loading", origin });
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

  const destinationEn = shortVenueName(getVenue(venueId)?.name.en ?? "the venue");
  const picked = routeState.status === "idle" ? null : routeState.origin;

  return (
    <div className="flex flex-col gap-section">
      <Button variant="outline" size="sm" className="self-start" onClick={() => onBack()}>
        Back
      </Button>
      <ScreenBand round="all">
        <ol className="flex flex-col">
          <RouteStop label="From" last={false}>
            {picked ? (
              <p className="font-billboard text-billboard uppercase">{picked.label}</p>
            ) : (
              <p className="text-headline-md font-semibold opacity-60">Choose a start</p>
            )}
          </RouteStop>
          <RouteStop label="To" last>
            <p className="font-billboard text-billboard uppercase">{destinationEn}</p>
          </RouteStop>
        </ol>
      </ScreenBand>

      <h1 className="text-headline-md font-semibold text-on-surface">Where are you starting?</h1>

      <div className="flex flex-col gap-gutter-md">
        <Button
          size="lg"
          variant="secondary"
          className="w-full"
          onClick={() => void startFromMyLocation()}
          disabled={busy}
        >
          <LocateIcon />
          Use my location
        </Button>
        {locationOff && <Alert title="Location is off. Search a place instead." />}

        <div aria-hidden="true" className="flex items-center gap-gutter-md text-label-md font-semibold uppercase text-on-surface-variant">
          <span className="h-px flex-1 bg-outline-variant" />
          or
          <span className="h-px flex-1 bg-outline-variant" />
        </div>

        <form
          onSubmit={submitSearch}
          role="search"
          className="flex min-h-touch-lg items-center gap-gutter-sm rounded-full border border-outline-variant bg-surface-low pl-gutter-lg pr-gutter-xs focus-within:border-primary focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary"
        >
          <label htmlFor={searchId} className="sr-only">Search a place</label>
          <span className="shrink-0 text-on-surface-variant">
            <SearchIcon />
          </span>
          <input
            id={searchId}
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            placeholder="Search a place"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="min-w-0 flex-1 bg-transparent text-title-md text-on-surface outline-none placeholder:text-on-surface-variant"
          />
          <Button type="submit" variant="inverse" className="shrink-0" pending={search.status === "loading"}>
            Search
          </Button>
        </form>
      </div>

      {search.status === "loading" && (
        <p role="status" className="text-body-md text-on-surface-variant">Searching…</p>
      )}
      {search.status === "done" && search.places.length === 0 && (
        <p className="rounded-lg bg-surface-low p-gutter-lg text-body-md text-on-surface-variant">No places found. Try another name.</p>
      )}
      {search.status === "done" && search.places.length > 0 && (
        <ul aria-label="Search results" className="flex flex-col divide-y divide-outline-variant overflow-hidden rounded-lg border border-outline-variant">
          {search.places.map((place) => (
            <li key={place.id}>
              <button
                type="button"
                disabled={busy}
                onClick={() => void requestRoute({ label: place.label, location: place.location, source: "search" })}
                className="flex min-h-touch-lg w-full items-center gap-gutter-md px-gutter-lg py-gutter-md text-left transition-colors duration-120 hover:bg-surface-low focus-visible:bg-surface-low focus-visible:outline-none active:bg-surface-low disabled:opacity-40"
              >
                <span className="flex size-touch shrink-0 items-center justify-center rounded-full bg-surface-low text-on-surface">
                  <PinIcon />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-title-md font-medium text-on-surface">{place.label}</span>
                  {place.labelKo !== place.label && (
                    <span lang="ko" className="font-ko text-body-sm text-on-surface-variant">{place.labelKo}</span>
                  )}
                </span>
                <span className="text-on-surface-variant">
                  <ChevronIcon />
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {search.status === "error" && (
        <ErrorState message={search.error.messageEn} staffPhrase={search.error.staffPhrase} onRetry={() => void searchPlaces(search.query)} />
      )}

      <section className="flex flex-col gap-gutter-sm">
        <h2 id="popular-starts" className="text-label-md font-semibold uppercase text-on-surface-variant">Popular starts</h2>
        <div role="group" aria-labelledby="popular-starts" className="flex flex-wrap gap-gutter-sm">
          {PRESETS.map((origin) => {
            const pressed = picked?.label === origin.label && picked.source === "preset";
            const loading = pressed && busy;
            return (
              <Button
                key={origin.label}
                variant={pressed ? "inverse" : "secondary"}
                aria-pressed={pressed}
                aria-busy={loading}
                disabled={busy}
                className={`inline-flex items-center gap-gutter-sm pl-gutter-md ${loading ? "disabled:opacity-100" : ""}`}
                onClick={() => void requestRoute(origin)}
              >
                <span aria-hidden="true" className="inline-flex size-gutter-xl shrink-0 items-center justify-center">
                  <span className={loading ? "hidden" : "inline-flex"}>
                    <SubwayIcon />
                  </span>
                  <span className={loading ? "inline-flex" : "hidden"}>
                    <SpinnerIcon />
                  </span>
                </span>
                {origin.label}
              </Button>
            );
          })}
        </div>
      </section>

      {busy && <p role="status" className="text-body-md font-medium text-on-surface">Finding a subway route…</p>}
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

function RouteStop({ label, last, children }: { label: string; last: boolean; children: ReactNode }) {
  return (
    <li className="flex gap-gutter-lg">
      <span aria-hidden="true" className="flex flex-col items-center pt-gutter-xs">
        <span className={`size-gutter-xl shrink-0 rounded-full border-4 border-on-band-lime ${last ? "bg-on-band-lime" : ""}`} />
        {!last && <span className="w-gutter-xs flex-1 bg-on-band-lime" />}
      </span>
      <div className={`flex min-w-0 flex-col gap-gutter-xs ${last ? "" : "pb-section"}`}>
        <span className="text-body-md font-medium">{label}</span>
        {children}
      </div>
    </li>
  );
}

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-gutter-xl">
      {children}
    </svg>
  );
}

function LocateIcon() {
  return (
    <Icon>
      <circle cx="12" cy="12" r="7" />
      <circle cx="12" cy="12" r="2.5" fill="currentColor" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
    </Icon>
  );
}

function SearchIcon() {
  return (
    <Icon>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </Icon>
  );
}

function PinIcon() {
  return (
    <Icon>
      <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </Icon>
  );
}

function SubwayIcon() {
  return (
    <Icon>
      <rect x="5" y="3" width="14" height="14" rx="3" />
      <path d="M5 11h14" />
      <circle cx="9" cy="14" r="0.75" fill="currentColor" />
      <circle cx="15" cy="14" r="0.75" fill="currentColor" />
      <path d="m8 21 2-4M16 21l-2-4" />
    </Icon>
  );
}

function SpinnerIcon() {
  return (
    <span className="inline-flex motion-safe:animate-spin">
      <Icon>
        <path d="M21 12a9 9 0 1 1-6.2-8.6" />
      </Icon>
    </span>
  );
}

function ChevronIcon() {
  return (
    <Icon>
      <path d="m9 6 6 6-6 6" />
    </Icon>
  );
}
