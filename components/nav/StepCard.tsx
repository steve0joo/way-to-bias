import type { ReactNode } from "react";
import type { RouteStep, StepKind } from "@/types/contracts";
import { Button } from "@/components/ui/Button";
import { DisplayTitle } from "@/components/ui/DisplayTitle";
import { ScreenBand } from "@/components/ui/ScreenBand";
import { StaffPhraseCard } from "@/components/ui/StaffPhraseCard";
import { StepProgress } from "@/components/ui/StepProgress";
import { LineBullet } from "./LineBullet";
import { known } from "./routeSummary";

const DATA_GAP_LABELS: Record<string, string> = {
  exitNo: "Exit number",
  trainDestination: "Train destination",
  toward: "Direction",
  firstStop: "Next stop",
  stopsTotal: "Number of stops",
  station: "Station",
};

const WALK_KINDS = new Set<StepKind>(["walk", "station_entrance", "arrive"]);
const BUS_KINDS = new Set<StepKind>(["bus_stop", "bus_board", "bus_ride"]);
const PAY_GUIDE_KINDS = new Set<StepKind>(["transit_card", "bus_board"]);

export function opensPayGuide(step: RouteStep): boolean {
  return PAY_GUIDE_KINDS.has(step.kind);
}

function dataGapLabels(dataGaps: string[]): string[] {
  return [...new Set(dataGaps.map((field) => DATA_GAP_LABELS[field] ?? "Some details"))];
}

function modeLabel(step: RouteStep): ReactNode {
  if (step.kind === "arrive") return "Arrived";
  if (WALK_KINDS.has(step.kind)) return "Walk";
  if (BUS_KINDS.has(step.kind)) return "Bus";
  if (step.line) {
    return (
      <>
        <LineBullet line={step.line} />
        {step.line.name.en}
      </>
    );
  }
  return "Transit";
}

export function stepFact(step: RouteStep): string | null {
  if (step.kind === "walk" || step.kind === "transfer") {
    const parts = [
      step.walkMinutes !== undefined ? `${step.walkMinutes} min` : null,
      step.walkMeters !== undefined ? `${step.walkMeters} m` : null,
    ].filter(Boolean);
    return parts.length > 0 ? `About ${parts.join(", ")}` : null;
  }
  if (step.kind === "board" && step.firstStop && known(step, "firstStop")) return `First stop: ${step.firstStop.en}`;
  if (step.kind === "bus_board" && (step.buses?.length ?? 0) > 1) return "Either bus works.";
  return null;
}

export function StepBand({ step, total }: { step: RouteStep; total: number }) {
  const walking = WALK_KINDS.has(step.kind);
  return (
    <ScreenBand tone={walking ? "lime" : "aubergine"} className="flex flex-col gap-gutter-lg">
      <StepProgress current={step.index + 1} total={total} label={modeLabel(step)} />
      <DisplayTitle className={`text-balance ${walking ? "" : "text-band-accent"}`}>{step.titleEn}</DisplayTitle>
    </ScreenBand>
  );
}

export function StepFoot({
  step,
  onCheckSign,
  onHowToPay,
  actions,
  children,
}: {
  step: RouteStep;
  onCheckSign(): void;
  onHowToPay(): void;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  const gapLabels = dataGapLabels(step.dataGaps);
  const fact = stepFact(step);
  return (
    <div className="flex flex-col gap-gutter-md px-gutter-md">
      {gapLabels.length > 0 && (
        <>
          <p className="text-title-md font-medium text-on-surface">{gapLabels.join(", ")} not available. Ask staff:</p>
          <StaffPhraseCard ko={step.staffPhrase.ko} en={step.staffPhrase.en} />
        </>
      )}
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        {gapLabels.length === 0 && fact && <p className="rounded-md bg-secondary-container px-gutter-lg py-gutter-sm text-label-eyebrow font-semibold text-on-secondary-container">{fact}</p>}
        <div className="ml-auto flex flex-wrap justify-end gap-gutter-sm">
          <StaffPhraseCard ko={step.staffPhrase.ko} en={step.staffPhrase.en} trigger="button" />
          {actions}
          {opensPayGuide(step) && (
            <Button variant="inverse" onClick={onHowToPay}>
              How to pay
            </Button>
          )}
          {step.signCheck && (
            <Button variant="inverse" onClick={onCheckSign}>
              Check a sign
            </Button>
          )}
        </div>
      </div>
      {children}
    </div>
  );
}

export function StepNav({ nextDisabled, onBack, onNext }: { nextDisabled: boolean; onBack(): void; onNext(): void }) {
  return (
    <nav aria-label="Steps" className="flex shrink-0 gap-gutter-sm px-section pb-section pt-gutter-md">
      <Button variant="secondary" size="lg" onClick={onBack}>
        Back
      </Button>
      <Button size="lg" className="flex-1" disabled={nextDisabled} onClick={onNext}>
        Next
      </Button>
    </nav>
  );
}
