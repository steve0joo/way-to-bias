import { useId } from "react";
import type { Route } from "@/types/contracts";
import { Button } from "@/components/ui/Button";
import { DisplayTitle } from "@/components/ui/DisplayTitle";
import { ScreenBand } from "@/components/ui/ScreenBand";
import { CheckCircleIcon } from "@/components/ui/icons";
import { LineBullet } from "./LineBullet";
import { CRITERION_LABELS, fareLabel, legShares, transfersLabel, type LegShare } from "./routeSummary";

const meters = new Intl.NumberFormat("en-US");

function WalkIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="size-section shrink-0">
      <circle cx="13" cy="4" r="2" />
      <path d="M9 21l2-6 3 3v3M7 12l3-4 4 1 3 3M10 8l1 7" />
    </svg>
  );
}

function BusIcon() {
  return (
    <svg data-icon="bus" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="size-4 shrink-0">
      <rect x="5" y="3" width="14" height="15" rx="2" />
      <path d="M5 11h14M8 21v-3M16 21v-3" />
      <circle cx="8.5" cy="14.5" r="0.5" fill="currentColor" />
      <circle cx="15.5" cy="14.5" r="0.5" fill="currentColor" />
    </svg>
  );
}

function LegSegment({ share, current }: { share: LegShare; current: boolean }) {
  const { leg } = share;
  const style = { flexGrow: share.share, ...(leg.kind === "subway" ? { backgroundColor: leg.line.color } : {}) };
  const tone =
    leg.kind === "walk"
      ? current
        ? "bg-on-primary/30"
        : "bg-on-surface/20"
      : leg.kind === "bus"
        ? current
          ? "bg-band-accent"
          : "bg-on-surface"
        : "";
  return <span data-leg={leg.kind} style={style} className={`h-3 min-w-3 basis-0 rounded-full ${tone}`} />;
}

function LegLabel({ share, current }: { share: LegShare; current: boolean }) {
  const { leg } = share;
  if (leg.kind === "walk") {
    return (
      <span className="flex items-center gap-gutter-xs">
        <WalkIcon />
        {share.walkMinutes !== undefined ? `${share.walkMinutes} min` : "Walk"}
      </span>
    );
  }
  if (leg.kind === "subway") {
    return (
      <span
        data-testid="leg-subway"
        style={{ borderColor: leg.line.color }}
        className="flex items-center gap-gutter-xs rounded-full border-2 bg-surface py-gutter-xs pe-gutter-sm ps-gutter-xs text-on-surface"
      >
        <LineBullet line={leg.line} />
        {leg.line.name.en}
      </span>
    );
  }
  return (
    <span
      data-testid="leg-bus"
      className={`flex items-center gap-gutter-xs rounded-full px-gutter-sm py-gutter-xs ${current ? "bg-band-accent text-on-band-accent" : "bg-on-surface text-surface"}`}
    >
      <BusIcon />
      {leg.names.length > 0 ? `Bus ${leg.names.join(" or ")}` : "Bus"}
    </span>
  );
}

function RouteCard({ route, current }: { route: Route; current: boolean }) {
  const { summary } = route;
  const fare = fareLabel(summary.fareWon);
  const shares = legShares(route);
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
      <div data-testid="leg-bar" aria-hidden="true" className="flex gap-gutter-xs">
        {shares.map((share, index) => (
          <LegSegment key={index} share={share} current={current} />
        ))}
      </div>
      <ol aria-label="Legs" className="flex flex-wrap items-center gap-x-gutter-sm gap-y-gutter-xs text-body-md font-medium">
        {shares.map((share, index) => (
          <li key={index} className="flex items-center gap-gutter-sm not-first:before:opacity-50 not-first:before:content-['›']">
            <LegLabel share={share} current={current} />
          </li>
        ))}
      </ol>
      <ul className={`flex flex-wrap gap-x-gutter-md gap-y-gutter-xs text-body-md ${current ? "text-on-primary/80" : "text-on-surface-variant"}`}>
        <li>{transfersLabel(summary.transfers)}</li>
        <li>{`${meters.format(summary.walkMeters)} m walk`}</li>
        {fare && <li>{fare}</li>}
      </ul>
    </div>
  );
}

function inOrder(route: Route, order: readonly string[] | undefined): { route: Route; alternativeIndex: number }[] {
  const all = [{ route, alternativeIndex: -1 }, ...(route.alternatives ?? []).map((r, i) => ({ route: r, alternativeIndex: i }))];
  if (!order) return all;
  const rank = (id: string) => {
    const i = order.indexOf(id);
    return i === -1 ? order.length : i;
  };
  return [...all].sort((a, b) => rank(a.route.id) - rank(b.route.id));
}

export function RoutePick({
  route,
  order,
  destinationEn,
  onSee,
  onChangeOrigin,
  onSwitchRoute,
  onBack,
}: {
  route: Route;
  order?: readonly string[];
  destinationEn: string;
  onSee(): void;
  onChangeOrigin(): void;
  onSwitchRoute(index: number): void;
  onBack?(): void;
}) {
  const name = useId();
  return (
    <div className="flex h-full flex-col">
      <ScreenBand className="flex flex-col gap-gutter-sm">
        <div className="flex items-center justify-between gap-gutter-sm">
          <DisplayTitle>Pick your route</DisplayTitle>
          <div className="flex shrink-0 gap-gutter-sm">
            {onBack && (
              <Button variant="outline" size="sm" onClick={() => onBack()}>
                Back
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => onChangeOrigin()}>
              Change start
            </Button>
          </div>
        </div>
        <ol aria-label="Trip" className="flex flex-wrap items-center gap-x-gutter-sm gap-y-gutter-xs text-body-md font-semibold">
          <li className="flex min-w-0 items-center gap-gutter-xs">
            <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full border-2 border-current" />
            <span className="sr-only">From</span>
            <span className="[overflow-wrap:break-word]">{route.origin.label}</span>
          </li>
          <li className="flex min-w-0 items-center gap-gutter-xs before:shrink-0 before:opacity-60 before:content-['→']">
            <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full bg-current" />
            <span className="sr-only">To</span>
            <span className="[overflow-wrap:break-word]">{destinationEn}</span>
          </li>
        </ol>
      </ScreenBand>
      <div className="flex min-h-0 flex-1 flex-col gap-gutter-md overflow-y-auto p-gutter-md pb-section">
        <div role="radiogroup" aria-label="Routes" className="flex flex-col gap-gutter-md">
          {inOrder(route, order).map(({ route: option, alternativeIndex }) => {
            const checked = alternativeIndex === -1;
            return (
              <label
                key={option.id}
                data-slot="route-option"
                data-state={checked ? "checked" : "unchecked"}
                className={`relative block cursor-pointer rounded-xl border-2 p-gutter-xl transition-[background-color,border-color,color,scale] duration-120 ease-out active:scale-98 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary ${
                  checked ? "border-primary bg-primary text-on-primary" : "border-transparent bg-band-tint text-on-band-tint hover:border-primary/40"
                }`}
              >
                <input
                  type="radio"
                  name={name}
                  value={option.id}
                  checked={checked}
                  onChange={() => !checked && onSwitchRoute(alternativeIndex)}
                  className="sr-only"
                />
                <span aria-hidden="true" className="absolute end-gutter-lg top-gutter-lg">
                  {checked ? (
                    <CheckCircleIcon className="size-7 text-primary-container" />
                  ) : (
                    <span className="block size-6 rounded-full border-2 border-current opacity-40" />
                  )}
                </span>
                <RouteCard route={option} current={checked} />
              </label>
            );
          })}
        </div>
        <Button size="lg" className="mx-gutter-md mt-auto" onClick={() => onSee()}>
          See route
        </Button>
      </div>
    </div>
  );
}
