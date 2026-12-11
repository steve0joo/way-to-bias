"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { KakaoMap } from "@/components/map/KakaoMap";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Toggle } from "@/components/ui/Toggle";
import { advanceByFix } from "@/lib/geo/advance";
import { useGeolocation } from "@/lib/geo/position";
import { routeSegments } from "@/lib/geo/segments";
import { useHeading } from "@/lib/heading/heading";
import { simulate, type SimFrame } from "@/lib/sim/simulate";
import type { MoveMode, Route, SignCheckResult } from "@/types/contracts";
import { GuideBanner } from "./GuideBanner";
import { RouteOverview } from "./RouteOverview";
import { SignCheckSheet } from "./SignCheckSheet";
import { StepCard } from "./StepCard";
import { StepProgress } from "./StepProgress";

export type NavigateScreenProps = {
  route: Route;
  stepIndex: number;
  mode: MoveMode;
  simSegmentSec: number;
  onStep(i: number): void;
  onMode(m: MoveMode): void;
  onArrived(): void;
  onChangeOrigin(): void;
  onSwitchRoute(index: number): void;
};

type SimState = { fromStep: number; frame: SimFrame };

type View = "overview" | "guide";

const OVERVIEW_CLOCK_MS = 30_000;

export function NavigateScreen({
  route,
  stepIndex,
  mode,
  simSegmentSec,
  onStep,
  onMode,
  onArrived,
  onChangeOrigin,
  onSwitchRoute,
}: NavigateScreenProps) {
  const [view, setView] = useState<View>(stepIndex === 0 ? "overview" : "guide");
  const guiding = view === "guide";
  const [nowMs, setNowMs] = useState(() => Date.now());
  const { fix, error } = useGeolocation(mode === "gps" && guiding);
  const { headingDeg, needsPermission, requestPermission } = useHeading();
  const segments = useMemo(() => routeSegments(route), [route]);
  const anchors = useMemo(() => route.steps.map((s) => s.anchor), [route]);
  const arrivedRef = useRef(false);
  const [sim, setSim] = useState<SimState | null>(null);
  const [sheetStep, setSheetStep] = useState<number | null>(null);
  const lastSignResultRef = useRef<SignCheckResult | null>(null);
  const onStepRef = useRef(onStep);

  useEffect(() => {
    onStepRef.current = onStep;
  }, [onStep]);

  const step = route.steps[stepIndex];
  const isFirstStep = stepIndex === 0;
  const isLastStep = stepIndex >= route.steps.length - 1;

  useEffect(() => {
    if (!fix) return;
    const next = advanceByFix(route.steps, stepIndex, fix);
    if (next !== stepIndex) onStep(next);
  }, [fix, stepIndex, route.steps, onStep]);

  useEffect(() => {
    if (mode !== "sim" || !guiding) return;
    const startStep = stepIndex;
    const t0 = Date.now();
    let reportedStep = startStep;
    const timer = setInterval(() => {
      const frame = simulate(route, startStep, Date.now() - t0, simSegmentSec * 1000);
      setSim({ fromStep: startStep, frame });
      if (frame.paused || frame.done) clearInterval(timer);
      if (frame.stepIndex !== reportedStep) {
        reportedStep = frame.stepIndex;
        onStepRef.current(frame.stepIndex);
      }
    }, 100);
    return () => clearInterval(timer);
  }, [mode, guiding, stepIndex, route, simSegmentSec]);

  useEffect(() => {
    if (guiding) return;
    const timer = setInterval(() => setNowMs(Date.now()), OVERVIEW_CLOCK_MS);
    return () => clearInterval(timer);
  }, [guiding]);

  function closeGuide() {
    setNowMs(Date.now());
    setSim(null);
    setView("overview");
  }

  useEffect(() => {
    if (step.kind !== "arrive" || arrivedRef.current) return;
    arrivedRef.current = true;
    onArrived();
  }, [step.kind, onArrived]);

  const simFrame =
    mode !== "sim" || !guiding ? null : sim?.fromStep === stepIndex ? sim.frame : simulate(route, stepIndex, 0, simSegmentSec * 1000);
  const me = simFrame
    ? { position: simFrame.position, accuracyM: null, headingDeg: simFrame.headingDeg }
    : fix
      ? { position: fix.position, accuracyM: fix.accuracyM, headingDeg }
      : null;

  function openSignCheck() {
    lastSignResultRef.current = null;
    setSheetStep(stepIndex);
  }

  function closeSignCheck() {
    setSheetStep(null);
    const followed = lastSignResultRef.current?.verdict === "FOLLOW";
    lastSignResultRef.current = null;
    if (mode === "sim" && followed) onStep(stepIndex + 1);
  }

  const map = (
    <KakaoMap
      key={view}
      segments={segments}
      anchors={anchors}
      currentAnchor={stepIndex}
      me={me}
      fit={guiding ? undefined : "route"}
    />
  );

  const statusText = guiding ? `Step ${stepIndex + 1} of ${route.steps.length}: ${step.titleEn}` : "";

  return (
    <div className="flex h-full flex-col">
      <p role="status" aria-live="polite" className="sr-only">{statusText}</p>
      {guiding ? (
        <>
          <div className="shrink-0 px-gutter-md pt-gutter-sm">
            <GuideBanner steps={route.steps} stepIndex={stepIndex} onClose={closeGuide} onPickStep={onStep} />
          </div>
          <div className="relative min-h-0 flex-1">
            {map}
            <div className="pointer-events-none absolute inset-x-gutter-md top-gutter-md flex flex-wrap items-start gap-gutter-sm">
              <div className="pointer-events-auto rounded-lg border border-outline-variant">
                <Toggle label="Simulated walk" checked={mode === "sim"} onChange={(on) => onMode(on ? "sim" : "gps")} />
              </div>
              {needsPermission && (
                <Button variant="secondary" className="pointer-events-auto" onClick={() => void requestPermission()}>
                  Enable compass
                </Button>
              )}
            </div>
          </div>
          {step.signCheck && (
            <SignCheckSheet
              key={stepIndex}
              target={step.signCheck}
              staffPhrase={step.staffPhrase}
              open={sheetStep === stepIndex}
              onClose={closeSignCheck}
              onResult={(result) => {
                lastSignResultRef.current = result;
              }}
            />
          )}
          <div data-testid="guide-sheet" className="flex max-h-2/5 shrink-0 flex-col rounded-t-xl bg-surface-container">
            <div className="flex min-h-0 flex-auto flex-col gap-gutter-md overflow-y-auto overscroll-contain px-gutter-lg pt-gutter-lg pb-gutter-md">
              <StepCard step={step} onCheckSign={openSignCheck} />
              {mode === "gps" && error && (
                <div className="flex flex-col gap-gutter-sm">
                  <Alert title="Location is off" />
                  <Button variant="secondary" onClick={() => onMode("sim")}>
                    Try Simulated walk
                  </Button>
                </div>
              )}
            </div>
            <div className="flex shrink-0 flex-col gap-gutter-md border-t border-outline-variant px-gutter-lg py-gutter-md">
              <StepProgress steps={route.steps} stepIndex={stepIndex} />
              <nav aria-label="Steps" className="flex gap-gutter-md">
                <Button
                  variant="secondary"
                  aria-label="Back"
                  className="min-w-touch px-gutter-md text-title-lg"
                  disabled={isFirstStep}
                  onClick={() => onStep(stepIndex - 1)}
                >
                  <span aria-hidden="true">‹</span>
                </Button>
                <Button className="flex-1" disabled={isLastStep} onClick={() => onStep(stepIndex + 1)}>
                  Next <span aria-hidden="true">›</span>
                </Button>
              </nav>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="min-h-0 flex-1">{map}</div>
          <div className="max-h-3/5 shrink-0 overflow-y-auto overscroll-contain rounded-t-xl bg-surface-container p-gutter-lg">
            <RouteOverview
              route={route}
              nowMs={nowMs}
              onGuide={() => setView("guide")}
              onChangeOrigin={onChangeOrigin}
              onSwitchRoute={onSwitchRoute}
            />
          </div>
        </>
      )}
    </div>
  );
}
