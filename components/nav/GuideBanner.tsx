"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { RouteStep } from "@/types/contracts";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { KoSignChip } from "@/components/ui/KoSignChip";

export function GuideBanner({
  steps,
  stepIndex,
  onClose,
  onPickStep,
}: {
  steps: RouteStep[];
  stepIndex: number;
  onClose(): void;
  onPickStep(index: number): void;
}) {
  const [listOpen, setListOpen] = useState(false);
  const countId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const currentItemRef = useRef<HTMLButtonElement>(null);
  const step = steps[stepIndex];
  const firstSign = step.lookFor[0];

  useEffect(() => {
    if (listOpen) currentItemRef.current?.focus();
  }, [listOpen]);

  function closeList() {
    setListOpen(false);
    triggerRef.current?.focus();
  }

  function pick(index: number) {
    closeList();
    if (index !== stepIndex) onPickStep(index);
  }

  return (
    <>
      <div className="flex items-stretch gap-gutter-md rounded-lg bg-surface-container p-gutter-lg">
        <span
          aria-hidden="true"
          data-testid="guide-line-color"
          className="w-gutter-xs shrink-0 rounded-full bg-outline"
          style={step.line ? { backgroundColor: step.line.color } : undefined}
        />
        <div className="flex min-w-0 flex-1 flex-col items-start gap-gutter-sm">
          <button
            ref={triggerRef}
            type="button"
            aria-label="All steps"
            aria-describedby={countId}
            aria-haspopup="dialog"
            onClick={() => setListOpen(true)}
            className="flex min-h-touch items-center gap-gutter-xs text-label-md font-bold tabular-nums text-on-surface-variant"
          >
            {stepIndex + 1} / {steps.length}
            <span aria-hidden="true">▾</span>
          </button>
          <span id={countId} hidden>{`Step ${stepIndex + 1} of ${steps.length}`}</span>
          <h2 className="font-display text-title-lg font-bold text-balance break-words text-on-surface">{step.titleEn}</h2>
          {firstSign && (
            <KoSignChip kind="follow" ko={firstSign.ko} en={firstSign.en === firstSign.ko ? undefined : firstSign.en} />
          )}
        </div>
        <button
          type="button"
          aria-label="Close guide"
          onClick={onClose}
          className="flex min-h-touch min-w-touch shrink-0 items-center justify-center self-start rounded-full text-title-lg text-on-surface-variant"
        >
          <span aria-hidden="true">✕</span>
        </button>
      </div>
      <BottomSheet open={listOpen} onClose={closeList} title="All steps">
        <ol className="flex flex-col gap-gutter-sm">
          {steps.map((item) => {
            const current = item.index === stepIndex;
            return (
              <li key={item.id}>
                <button
                  ref={current ? currentItemRef : undefined}
                  type="button"
                  aria-current={current ? "step" : undefined}
                  onClick={() => pick(item.index)}
                  className={`flex min-h-touch w-full items-center gap-gutter-md rounded-md border p-gutter-md text-start text-body-md ${
                    current
                      ? "border-primary bg-surface-high font-bold text-on-surface"
                      : "border-outline-variant text-on-surface-variant"
                  }`}
                >
                  <span className="shrink-0 text-label-md font-bold tabular-nums">{item.index + 1}</span>
                  <span className="min-w-0 break-words">{item.titleEn}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </BottomSheet>
    </>
  );
}
