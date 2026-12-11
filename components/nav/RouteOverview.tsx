import { useId } from "react";
import type { Route, RouteMode } from "@/types/contracts";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

const MODE_LABELS: Record<RouteMode, string> = {
  subway: "Subway",
  bus_and_subway: "Bus + Subway",
  bus: "Bus",
  walk: "Walk",
};

const seoulClock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Seoul",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function arriveAboutLabel(nowMs: number, totalMinutes: number): string {
  return `Arrive about ${seoulClock.format(nowMs + totalMinutes * 60_000)} if you leave now`;
}

function transfersLabel(transfers: number): string {
  return transfers === 1 ? "1 transfer" : `${transfers} transfers`;
}

function busNames(route: Route): string[] {
  const names = route.steps
    .filter((step) => step.kind === "bus_board")
    .flatMap((step) => (step.buses ?? []).map((bus) => bus.name));
  return [...new Set(names)];
}

function RouteLine({ route, current }: { route: Route; current: boolean }) {
  const { summary } = route;
  return (
    <div className="flex flex-col gap-gutter-sm">
      <div className="flex items-center gap-gutter-sm">
        <span className="font-display text-title-md font-bold text-on-surface">{MODE_LABELS[summary.mode]}</span>
        {current && <Badge tone="brand">Current</Badge>}
      </div>
      <div className="flex flex-wrap gap-x-gutter-md gap-y-gutter-xs text-body-md text-on-surface-variant">
        <span aria-hidden={current || undefined}>{`${summary.totalMinutes} min`}</span>
        <span>{transfersLabel(summary.transfers)}</span>
        <span>{`${summary.walkMeters} m walk`}</span>
      </div>
      <div className="flex flex-wrap items-center gap-gutter-sm">
        {summary.lines.map((line) => (
          <span key={line.id} className="inline-flex items-center gap-gutter-xs text-label-md font-semibold text-on-surface">
            <span
              data-testid={`line-${line.id}`}
              aria-hidden="true"
              className="size-gutter-sm rounded-full"
              style={{ backgroundColor: line.color }}
            />
            {line.name.en}
          </span>
        ))}
        {busNames(route).map((name) => (
          <Badge key={name} tone="neutral">
            {name}
          </Badge>
        ))}
      </div>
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
  const { summary } = route;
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
          <h2 className="font-display text-display-md-mobile font-bold text-on-surface">{`${summary.totalMinutes} min`}</h2>
          <Button className="shrink-0" onClick={() => onGuide()}>
            Guide me
          </Button>
        </div>
        <p className="text-body-md text-on-surface-variant">{arriveAboutLabel(nowMs, summary.totalMinutes)}</p>
      </div>
      <ul aria-label="Routes" className="flex flex-col gap-gutter-md">
        <li aria-current="true" className="rounded-md border border-outline-variant bg-surface-high p-gutter-lg">
          <RouteLine route={route} current />
        </li>
        {(route.alternatives ?? []).map((alternative, index) => (
          <li key={alternative.id}>
            <button
              type="button"
              onClick={() => onSwitchRoute(index)}
              className="min-h-touch w-full rounded-md border border-outline p-gutter-lg text-start transition-opacity duration-120 ease-out active:opacity-80"
            >
              <RouteLine route={alternative} current={false} />
            </button>
          </li>
        ))}
      </ul>
      <p className="text-label-md text-on-surface-variant">{`via ${route.provider.name}`}</p>
    </div>
  );
}
