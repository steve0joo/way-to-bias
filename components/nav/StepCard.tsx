import type { ReactNode } from "react";
import type { RouteStep } from "@/types/contracts";
import { Button } from "@/components/ui/Button";
import { KoSignChip } from "@/components/ui/KoSignChip";
import { StaffPhraseCard } from "@/components/ui/StaffPhraseCard";
import { distanceLabel } from "./distance";

const DATA_GAP_LABELS: Record<string, string> = {
  exitNo: "Exit number",
  trainDestination: "Train destination",
  toward: "Direction",
  firstStop: "Next stop",
  stopsTotal: "Number of stops",
  station: "Station",
};

const STOP_COUNT_KINDS = new Set<RouteStep["kind"]>(["ride", "bus_ride"]);

function signMeaning(sign: { ko: string; en: string }): string | undefined {
  return sign.en === sign.ko ? undefined : sign.en;
}

function dataGapLabels(dataGaps: string[]): string[] {
  return [...new Set(dataGaps.map((field) => DATA_GAP_LABELS[field] ?? "Some details"))];
}

function stepFacts(step: RouteStep): { key: string; content: ReactNode }[] {
  const known = (field: keyof RouteStep) => !step.dataGaps.includes(field);
  const facts: { key: string; content: ReactNode }[] = [];
  if (step.exitNo !== undefined && known("exitNo")) {
    facts.push({ key: "exitNo", content: `Exit ${step.exitNo}` });
  }
  if (step.stopsTotal !== undefined && known("stopsTotal") && STOP_COUNT_KINDS.has(step.kind)) {
    facts.push({ key: "stopsTotal", content: `${step.stopsTotal} stops` });
  }
  if (step.firstStop !== undefined && known("firstStop")) {
    facts.push({
      key: "firstStop",
      content: (
        <>
          Next stop: <span lang="ko" className="font-ko">{step.firstStop.ko}</span> {step.firstStop.en}
        </>
      ),
    });
  }
  return facts;
}

export function StepPeek({ step, distanceLeftM }: { step: RouteStep; distanceLeftM?: number | null }) {
  return (
    <div className="flex flex-col gap-gutter-xs">
      {typeof distanceLeftM === "number" && (
        <p className="text-title-md font-bold tabular-nums text-on-surface">{`${distanceLabel(distanceLeftM)} left`}</p>
      )}
      <p className="text-body-md text-pretty text-on-surface">{step.instructionEn}</p>
    </div>
  );
}

export function StepDetails({ step, onCheckSign }: { step: RouteStep; onCheckSign(): void }) {
  const facts = stepFacts(step);
  const gapLabels = dataGapLabels(step.dataGaps);

  return (
    <div className="flex flex-col gap-gutter-md">
      {facts.map((fact) => (
        <p key={fact.key} className="text-title-md font-bold break-words text-on-surface">
          {fact.content}
        </p>
      ))}
      {step.lookFor.length > 0 && (
        <div className="flex flex-wrap gap-gutter-sm">
          {step.lookFor.map((sign) => (
            <KoSignChip key={sign.ko} kind="follow" ko={sign.ko} en={signMeaning(sign)} />
          ))}
        </div>
      )}
      {step.avoid.length > 0 && (
        <div className="flex flex-wrap gap-gutter-sm">
          {step.avoid.map((sign) => (
            <KoSignChip key={sign.ko} kind="avoid" ko={sign.ko} en={signMeaning(sign)} />
          ))}
        </div>
      )}
      <div className="flex flex-col gap-gutter-sm">
        {gapLabels.length > 0 && (
          <p className="text-body-sm text-pretty text-on-surface-variant">
            {gapLabels.join(", ")} not available. Ask staff:
          </p>
        )}
        <div>
          <StaffPhraseCard ko={step.staffPhrase.ko} en={step.staffPhrase.en} />
        </div>
      </div>
      {step.signCheck && <Button onClick={onCheckSign}>Check a sign</Button>}
    </div>
  );
}

export function StepCard({ step, onCheckSign }: { step: RouteStep; onCheckSign(): void }) {
  return (
    <section className="flex flex-col gap-gutter-md">
      <StepPeek step={step} />
      <StepDetails step={step} onCheckSign={onCheckSign} />
    </section>
  );
}
