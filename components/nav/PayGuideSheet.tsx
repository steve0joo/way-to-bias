"use client";

import { useId, useState } from "react";
import { getPayGuide } from "@/lib/fares/payGuide";
import type { PayFact, PayGuideSection, PayGuideTopic, Route, SourceRef } from "@/types/contracts";
import { DisplayTitle } from "@/components/ui/DisplayTitle";
import { fareLabel } from "./routeSummary";
import { ART, ART_VIEW_BOX } from "./sceneArtData";
import { MachineArt } from "./StepScene";

const checkedDate = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric", year: "numeric" });

export function sourceLine(sources: SourceRef[]): string {
  const labels = [...new Set(sources.map((source) => source.label))];
  const checked = sources.map((source) => source.checkedAt).filter((date): date is string => Boolean(date)).sort().at(-1);
  const names = `Source: ${labels.join(", ")}.`;
  return checked ? `${names} Checked ${checkedDate.format(new Date(`${checked}T00:00:00Z`))}.` : names;
}

const MARK_BASE = "flex size-9 shrink-0 items-center justify-center rounded-full text-title-md font-semibold leading-none";

function FactMark({ fact, stepNo }: { fact: PayFact; stepNo: number }) {
  if (fact.mark === "step") {
    return <span data-testid="fact-step" className={`${MARK_BASE} bg-primary text-on-primary`}>{stepNo}</span>;
  }
  if (fact.mark === "yes" || fact.mark === "no") {
    const yes = fact.mark === "yes";
    return (
      <span className={`${MARK_BASE} text-surface ${yes ? "bg-mark-yes" : "bg-mark-no"}`}>
        <span aria-hidden="true">{yes ? "✓" : "✕"}</span>
        <span className="sr-only">{yes ? "Yes" : "No"}</span>
      </span>
    );
  }
  return <span aria-hidden="true" className={`${MARK_BASE} bg-band-tint text-on-band-tint`}>i</span>;
}

function FactList({ facts, className = "" }: { facts: PayFact[]; className?: string }) {
  return (
    <ul className={`flex flex-col gap-gutter-md ${className}`}>
      {facts.map((fact, index) => (
        <li key={fact.textEn} className="flex items-center gap-gutter-md text-title-md font-medium leading-snug">
          <FactMark fact={fact} stepNo={facts.slice(0, index + 1).filter((earlier) => earlier.mark === "step").length} />
          <span>{fact.textEn}</span>
        </li>
      ))}
    </ul>
  );
}

function SectionArt({ section }: { section: PayGuideSection }) {
  if (section.topic === "which") return null;
  const bus = section.topic === "bus";
  return (
    <div className={`relative h-52 shrink-0 overflow-hidden rounded-xl ${bus ? "bg-band-papaya" : "bg-band-candy"}`}>
      <svg aria-hidden="true" viewBox={bus ? ART_VIEW_BOX.busBoard : "0 0 366 300"} className="absolute inset-x-0 bottom-0 h-auto w-full">
        {bus ? ART.busBoard({ buses: [] }) : <MachineArt />}
      </svg>
      {section.sign && (
        <p className="absolute inset-x-gutter-lg top-gutter-lg flex flex-col rounded-lg bg-primary px-gutter-lg py-gutter-md text-on-primary">
          <span className="text-sign font-semibold leading-tight">{section.sign.en}</span>
          <span lang="ko" className="font-ko text-title-lg font-medium opacity-90">{section.sign.ko}</span>
        </p>
      )}
    </div>
  );
}

const OPTION_TONES = ["bg-band-candy text-on-band-candy", "bg-band-papaya text-on-band-papaya"];

export function PayGuideSheet({
  open,
  initialTopic,
  fareWon,
  onClose,
}: {
  open: boolean;
  initialTopic: PayGuideTopic;
  fareWon?: Route["summary"]["fareWon"];
  onClose(): void;
}) {
  const guide = getPayGuide();
  const [topic, setTopic] = useState(initialTopic);
  const panelId = useId();
  if (!open) return null;
  const section = guide.sections.find((candidate) => candidate.topic === topic) ?? guide.sections[0];
  const fare = fareLabel(fareWon);

  return (
    <div role="dialog" aria-modal="true" aria-label="How to pay" className="fixed inset-0 z-40 flex flex-col bg-surface text-on-surface">
      <div className="flex shrink-0 flex-col gap-gutter-md bg-primary p-section text-on-primary">
        <div className="flex items-center justify-between text-body-md font-medium">
          <span>How to pay</span>
          <button type="button" onClick={onClose} className="min-h-touch underline underline-offset-4">
            Close
          </button>
        </div>
        <div role="tablist" aria-label="Topics" className="flex gap-gutter-xs rounded-full bg-art-ink-softer p-gutter-xs">
          {guide.sections.map((candidate) => (
            <button
              key={candidate.topic}
              type="button"
              role="tab"
              aria-selected={candidate.topic === section.topic}
              aria-controls={panelId}
              onClick={() => setTopic(candidate.topic)}
              className={`min-h-touch flex-1 whitespace-nowrap rounded-full px-gutter-sm text-body-sm font-medium ${
                candidate.topic === section.topic ? "bg-surface text-on-surface" : ""
              }`}
            >
              {candidate.tabEn}
            </button>
          ))}
        </div>
        <DisplayTitle as="h2" className="text-balance text-primary-container">{section.titleEn}</DisplayTitle>
      </div>
      <div id={panelId} role="tabpanel" className="flex min-h-0 flex-1 flex-col gap-gutter-lg overflow-y-auto p-gutter-md">
        <SectionArt section={section} />
        {section.options && (
          <div className="grid grid-cols-2 gap-gutter-sm">
            {section.options.map((option, index) => (
              <div key={option.id} data-testid={`option-${option.id}`} className={`flex flex-col gap-gutter-md rounded-xl p-gutter-lg ${OPTION_TONES[index % OPTION_TONES.length]}`}>
                <p className="text-title-lg font-medium leading-tight">{option.nameEn}</p>
                {option.id === "tmoney" && fare && (
                  <p>
                    <span className="block font-billboard text-billboard">{fare}</span>
                    <span className="block text-label-md">this trip, by card</span>
                  </p>
                )}
                <ul className="flex flex-col gap-gutter-md text-body-md font-medium leading-relaxed">
                  {option.facts.map((fact) => (
                    <li key={fact.textEn}>{fact.textEn}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
        <FactList facts={section.facts} className="px-gutter-md" />
        <p className="mt-auto px-gutter-md pb-gutter-md text-label-md text-on-surface-variant">{sourceLine(guide.sources)}</p>
      </div>
    </div>
  );
}
