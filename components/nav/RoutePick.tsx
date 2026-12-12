import { Fragment } from "react";
import type { Route } from "@/types/contracts";
import { Button } from "@/components/ui/Button";
import { DisplayTitle } from "@/components/ui/DisplayTitle";
import { ScreenBand } from "@/components/ui/ScreenBand";
import { LineBullet } from "./LineBullet";
import { CRITERION_LABELS, fareLabel, routeLegs, transfersLabel, type Leg } from "./routeSummary";

function WalkIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="size-section shrink-0">
      <circle cx="13" cy="4" r="2" />
      <path d="M9 21l2-6 3 3v3M7 12l3-4 4 1 3 3M10 8l1 7" />
    </svg>
  );
}

function LegView({ leg }: { leg: Leg }) {
  if (leg.kind === "walk") return <WalkIcon />;
  if (leg.kind === "subway") {
    return (
      <span className="flex min-h-9 min-w-0 flex-1 items-center gap-gutter-sm rounded-full pe-gutter-md ps-gutter-xs text-body-md font-medium text-surface" style={{ backgroundColor: leg.line.color }}>
        <LineBullet line={leg.line} inverted />
        <span className="truncate">{leg.line.name.en}</span>
      </span>
    );
  }
  return (
    <span data-testid="leg-bus" className="flex min-h-9 min-w-0 flex-1 items-center rounded-full bg-on-surface px-gutter-lg text-body-md font-medium text-surface">
      <span className="truncate">{leg.names.length > 0 ? `Bus ${leg.names.join(" or ")}` : "Bus"}</span>
    </span>
  );
}

function RouteCard({ route, current }: { route: Route; current: boolean }) {
  const { summary } = route;
  const fare = fareLabel(summary.fareWon);
  return (
    <div className="flex flex-col gap-gutter-md">
      {(route.criteria?.length ?? 0) > 0 && (
        <div className="flex flex-wrap gap-gutter-xs">
          {route.criteria?.map((criterion) => (
            <span
              key={criterion}
              data-testid="criterion"
              className={`rounded-full px-gutter-md py-gutter-xs text-body-sm font-medium ${current ? "bg-surface text-on-surface" : "bg-primary text-on-primary"}`}
            >
              {CRITERION_LABELS[criterion]}
            </span>
          ))}
        </div>
      )}
      <p className={`font-billboard uppercase ${current ? "text-billboard-xl text-primary-container" : "text-billboard"}`}>{`${summary.totalMinutes} min`}</p>
      <div className="flex items-center gap-gutter-sm">
        {routeLegs(route).map((leg, index) => (
          <Fragment key={index}>
            {index > 0 && <span aria-hidden="true" className="w-gutter-xl shrink-0 border-t-4 border-dotted border-current opacity-50" />}
            <LegView leg={leg} />
          </Fragment>
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-gutter-lg gap-y-gutter-xs text-title-md font-medium">
        <li>{transfersLabel(summary.transfers)}</li>
        <li>{`${summary.walkMeters} m walk`}</li>
        {fare && <li>{fare}</li>}
      </ul>
    </div>
  );
}

export function RoutePick({
  route,
  destinationEn,
  onSee,
  onChangeOrigin,
  onSwitchRoute,
}: {
  route: Route;
  destinationEn: string;
  onSee(): void;
  onChangeOrigin(): void;
  onSwitchRoute(index: number): void;
}) {
  return (
    <div className="flex h-full flex-col">
      <ScreenBand className="flex flex-col gap-gutter-lg">
        <div className="flex items-center justify-between gap-gutter-md text-body-md font-medium">
          <span className="min-w-0 truncate">{`${route.origin.label} to ${destinationEn}`}</span>
          <button type="button" onClick={() => onChangeOrigin()} className="min-h-touch shrink-0 underline underline-offset-4">
            Change start
          </button>
        </div>
        <DisplayTitle>Pick your route</DisplayTitle>
      </ScreenBand>
      <div className="flex min-h-0 flex-1 flex-col gap-gutter-md overflow-y-auto p-gutter-md pb-section">
        <ul aria-label="Routes" className="flex flex-col gap-gutter-md">
          <li aria-current="true" className="rounded-xl bg-primary p-gutter-xl text-on-primary">
            <RouteCard route={route} current />
          </li>
          {(route.alternatives ?? []).map((alternative, index) => (
            <li key={alternative.id}>
              <button
                type="button"
                onClick={() => onSwitchRoute(index)}
                className="w-full rounded-xl bg-band-tint p-gutter-xl text-start text-on-band-tint transition-opacity duration-120 ease-out active:opacity-80"
              >
                <RouteCard route={alternative} current={false} />
              </button>
            </li>
          ))}
        </ul>
        <Button size="lg" className="mx-gutter-md mt-auto" onClick={() => onSee()}>
          See route
        </Button>
      </div>
    </div>
  );
}
