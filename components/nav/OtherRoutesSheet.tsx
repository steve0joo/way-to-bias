import type { Route, RouteMode } from "@/types/contracts";
import { Badge } from "@/components/ui/Badge";
import { BottomSheet } from "@/components/ui/BottomSheet";

const MODE_LABELS: Record<RouteMode, string> = {
  subway: "Subway",
  bus_and_subway: "Bus + Subway",
  bus: "Bus",
  walk: "Walk",
};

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
        <span>{`${summary.totalMinutes} min`}</span>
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

export function OtherRoutesSheet({
  route,
  open,
  onClose,
  onPick,
}: {
  route: Route;
  open: boolean;
  onClose(): void;
  onPick(index: number): void;
}) {
  return (
    <BottomSheet open={open} onClose={onClose} title="Other routes">
      <ul aria-label="Routes" className="flex flex-col gap-gutter-md">
        <li aria-current="true" className="rounded-md border border-outline-variant bg-surface-high p-gutter-lg">
          <RouteLine route={route} current />
        </li>
        {(route.alternatives ?? []).map((alternative, index) => (
          <li key={alternative.id}>
            <button
              type="button"
              onClick={() => onPick(index)}
              className="min-h-touch w-full rounded-md border border-outline-variant p-gutter-lg text-left transition-opacity duration-120 ease-out active:opacity-80"
            >
              <RouteLine route={alternative} current={false} />
            </button>
          </li>
        ))}
      </ul>
    </BottomSheet>
  );
}
