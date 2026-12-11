import { Fragment, useId } from "react";
import type { LineRef, Route, RouteCriterion, RouteMode } from "@/types/contracts";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

const MODE_LABELS: Record<RouteMode, string> = {
  subway: "Subway",
  bus_and_subway: "Bus + Subway",
  bus: "Bus",
  walk: "Walk",
};

export const CRITERION_LABELS: Record<RouteCriterion, string> = {
  fastest: "Fastest",
  fewest_transfers: "Fewest transfers",
  least_walking: "Least walking",
};

const CRITERION_PHRASES: Record<RouteCriterion, string> = {
  fastest: "the fastest",
  fewest_transfers: "the one with the fewest transfers",
  least_walking: "the one with the least walking",
};

const seoulClock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Seoul",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function clockLabel(ms: number): string {
  return seoulClock.format(ms);
}

function arrivalMs(nowMs: number, totalMinutes: number): number {
  return nowMs + totalMinutes * 60_000;
}

export function timeRangeLabel(nowMs: number, totalMinutes: number): string {
  return `${clockLabel(nowMs)} – ${clockLabel(arrivalMs(nowMs, totalMinutes))}`;
}

export type Leg =
  | { kind: "walk" }
  | { kind: "subway"; line: LineRef; stops: number | null }
  | { kind: "bus"; names: string[]; stops: number | null };

export function routeLegs(route: Route): Leg[] {
  const legs: Leg[] = [];
  route.steps.forEach((step, index) => {
    const last = legs.at(-1);
    if (step.kind === "walk" || step.kind === "arrive") {
      if (last?.kind !== "walk") legs.push({ kind: "walk" });
      return;
    }
    if (step.kind === "ride" && step.line) {
      const stops = step.stopsTotal ?? null;
      if (last?.kind === "subway" && last.line.id === step.line.id) {
        last.stops = last.stops !== null && stops !== null ? last.stops + stops : null;
        return;
      }
      legs.push({ kind: "subway", line: step.line, stops });
      return;
    }
    if (step.kind === "bus_ride") {
      const previous = route.steps[index - 1];
      const buses = step.buses ?? (previous?.kind === "bus_board" ? previous.buses : undefined) ?? [];
      legs.push({ kind: "bus", names: buses.map((bus) => bus.name), stops: step.stopsTotal ?? null });
    }
  });
  return legs;
}

export function whyThisRoute(route: Route, routeCount: number): { title: string; body: string } | null {
  const criteria = route.criteria ?? [];
  if (criteria.length === 0) return null;
  const title = criteria.map((criterion) => CRITERION_LABELS[criterion]).join(" · ");
  const body =
    routeCount === 1
      ? "This is the only route found."
      : `Out of ${routeCount} routes, this one is ${criteria.map((criterion) => CRITERION_PHRASES[criterion]).join(" and ")}.`;
  return { title, body };
}

function transfersLabel(transfers: number): string {
  if (transfers === 0) return "Direct";
  return transfers === 1 ? "1 transfer" : `${transfers} transfers`;
}

function stopsLabel(stops: number): string {
  return stops === 1 ? "1 stop" : `${stops} stops`;
}

function LegView({ leg }: { leg: Leg }) {
  if (leg.kind === "walk") {
    return (
      <span data-testid="leg-walk" role="img" aria-label="Walk" className="inline-flex items-center">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-gutter-lg"
        >
          <circle cx="13" cy="4" r="2" />
          <path d="M9 21l2-6 3 3v3M7 12l3-4 4 1 3 3M10 8l1 7" />
        </svg>
      </span>
    );
  }
  if (leg.kind === "subway") {
    return (
      <span className="inline-flex items-center gap-gutter-xs">
        <span
          data-testid={`line-${leg.line.id}`}
          aria-hidden="true"
          className="size-gutter-sm rounded-full"
          style={{ backgroundColor: leg.line.color }}
        />
        <span className="font-semibold text-on-surface">{leg.line.name.en}</span>
        {leg.stops !== null && <span>{stopsLabel(leg.stops)}</span>}
      </span>
    );
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-gutter-xs">
      {leg.names.map((name) => (
        <Badge key={name} tone="neutral">
          {name}
        </Badge>
      ))}
      {leg.stops !== null && <span>{stopsLabel(leg.stops)}</span>}
    </span>
  );
}

function RouteCard({ route, nowMs, current }: { route: Route; nowMs: number; current: boolean }) {
  const { summary } = route;
  return (
    <div className="flex flex-col gap-gutter-sm">
      <div className="flex flex-wrap items-center gap-gutter-sm">
        <span className="font-display text-title-md font-bold text-on-surface">{`${summary.totalMinutes} min`}</span>
        {(route.criteria ?? []).map((criterion) => (
          <Badge key={criterion} tone="brand">
            {CRITERION_LABELS[criterion]}
          </Badge>
        ))}
        {current && <Badge tone="brand">Current</Badge>}
      </div>
      <p className="text-body-md tabular-nums text-on-surface-variant">{timeRangeLabel(nowMs, summary.totalMinutes)}</p>
      <div className="flex flex-wrap items-center gap-gutter-sm text-label-md text-on-surface-variant">
        {routeLegs(route).map((leg, index) => (
          <Fragment key={index}>
            {index > 0 && <span aria-hidden="true">›</span>}
            <LegView leg={leg} />
          </Fragment>
        ))}
      </div>
      <div className="flex flex-wrap gap-x-gutter-md gap-y-gutter-xs text-body-md text-on-surface-variant">
        <span className="font-semibold text-on-surface">{MODE_LABELS[summary.mode]}</span>
        <span>{transfersLabel(summary.transfers)}</span>
        <span>{`${summary.walkMeters} m walk`}</span>
      </div>
    </div>
  );
}

export function RouteOverviewPeek({
  route,
  nowMs,
  onGuide,
  onChangeOrigin,
}: {
  route: Route;
  nowMs: number;
  onGuide(): void;
  onChangeOrigin(): void;
}) {
  const { totalMinutes } = route.summary;
  const originId = useId();
  return (
    <div className="flex flex-col gap-gutter-md">
      <div className="flex items-center justify-between gap-gutter-md">
        <p id={originId} className="flex min-w-0 items-baseline gap-gutter-sm">
          <span className="shrink-0 text-label-md font-semibold text-on-surface-variant">From</span>
          <span className="min-w-0 text-body-md font-semibold text-pretty wrap-break-word text-on-surface">{route.origin.label}</span>
        </p>
        <Button variant="ghost" aria-describedby={originId} className="shrink-0" onClick={() => onChangeOrigin()}>
          Change
        </Button>
      </div>
      <div className="flex flex-col gap-gutter-xs">
        <div className="flex items-center justify-between gap-gutter-md">
          <h2 className="font-display text-display-md-mobile font-bold tabular-nums text-on-surface">
            {`Arrive ${clockLabel(arrivalMs(nowMs, totalMinutes))}`}
          </h2>
          <Button className="shrink-0" onClick={() => onGuide()}>
            Guide me
          </Button>
        </div>
        <p className="text-body-md text-on-surface-variant">{`${totalMinutes} min if you leave now`}</p>
      </div>
    </div>
  );
}

export function RouteOverviewBody({
  route,
  nowMs,
  onSwitchRoute,
}: {
  route: Route;
  nowMs: number;
  onSwitchRoute(index: number): void;
}) {
  const alternatives = route.alternatives ?? [];
  const why = whyThisRoute(route, 1 + alternatives.length);
  return (
    <div className="flex flex-col gap-gutter-md">
      {why && (
        <Card className="flex flex-col gap-gutter-xs">
          <p className="text-label-eyebrow font-semibold text-on-surface-variant">Why this route</p>
          <p className="text-title-md font-bold text-on-surface">{why.title}</p>
          <p className="text-body-md text-on-surface-variant">{why.body}</p>
        </Card>
      )}
      <ul aria-label="Routes" className="flex flex-col gap-gutter-md">
        <li aria-current="true" className="rounded-md border border-primary bg-surface-high p-gutter-lg">
          <RouteCard route={route} nowMs={nowMs} current />
        </li>
        {alternatives.map((alternative, index) => (
          <li key={alternative.id}>
            <button
              type="button"
              onClick={() => onSwitchRoute(index)}
              className="min-h-touch w-full rounded-md border border-outline p-gutter-lg text-start transition-opacity duration-120 ease-out active:opacity-80"
            >
              <RouteCard route={alternative} nowMs={nowMs} current={false} />
            </button>
          </li>
        ))}
      </ul>
      <p className="text-label-md text-on-surface-variant">{`via ${route.provider.name}`}</p>
    </div>
  );
}

export function RouteOverview({
  route,
  nowMs,
  onGuide,
  onChangeOrigin,
  onSwitchRoute,
}: {
  route: Route;
  nowMs: number;
  onGuide(): void;
  onChangeOrigin(): void;
  onSwitchRoute(index: number): void;
}) {
  return (
    <div className="flex flex-col gap-gutter-md">
      <RouteOverviewPeek route={route} nowMs={nowMs} onGuide={onGuide} onChangeOrigin={onChangeOrigin} />
      <RouteOverviewBody route={route} nowMs={nowMs} onSwitchRoute={onSwitchRoute} />
    </div>
  );
}
