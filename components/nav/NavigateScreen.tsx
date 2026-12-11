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
import { OtherRoutesSheet } from "./OtherRoutesSheet";
import { SignCheckSheet } from "./SignCheckSheet";
import { StepCard } from "./StepCard";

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
  const { fix, error } = useGeolocation(mode === "gps");
  const { headingDeg, needsPermission, requestPermission } = useHeading();
  const segments = useMemo(() => routeSegments(route), [route]);
  const anchors = useMemo(() => route.steps.map((s) => s.anchor), [route]);
  const arrivedRef = useRef(false);
  const [sim, setSim] = useState<SimState | null>(null);
  const [sheetStep, setSheetStep] = useState<number | null>(null);
  const [routesOpen, setRoutesOpen] = useState(false);
  const lastSignResultRef = useRef<SignCheckResult | null>(null);
  const onStepRef = useRef(onStep);

  useEffect(() => {
    onStepRef.current = onStep;
  }, [onStep]);

  const step = route.steps[stepIndex];
  const isFirstStep = stepIndex === 0;
  const isLastStep = stepIndex >= route.steps.length - 1;
  const hasAlternatives = (route.alternatives?.length ?? 0) > 0;

  useEffect(() => {
    if (!fix) return;
    const next = advanceByFix(route.steps, stepIndex, fix);
    if (next !== stepIndex) onStep(next);
  }, [fix, stepIndex, route.steps, onStep]);

  useEffect(() => {
    if (mode !== "sim") return;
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
  }, [mode, stepIndex, route, simSegmentSec]);

  useEffect(() => {
    if (step.kind !== "arrive" || arrivedRef.current) return;
    arrivedRef.current = true;
    onArrived();
  }, [step.kind, onArrived]);

  const simFrame =
    mode !== "sim" ? null : sim?.fromStep === stepIndex ? sim.frame : simulate(route, stepIndex, 0, simSegmentSec * 1000);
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

  return (
    <div className="flex h-full flex-col">
      <div className="basis-2/5 shrink-0">
        <KakaoMap segments={segments} anchors={anchors} currentAnchor={stepIndex} me={me} />
      </div>
      <div className="flex flex-1 flex-col gap-gutter-md overflow-y-auto p-gutter-lg">
        {mode === "gps" && error && (
          <div className="flex flex-col gap-gutter-sm">
            <Alert title="Location is off" />
            <Button variant="secondary" onClick={() => onMode("sim")}>
              Try Simulated walk
            </Button>
          </div>
        )}
        {needsPermission && (
          <Button variant="ghost" onClick={() => void requestPermission()}>
            Enable compass
          </Button>
        )}
        <StepCard step={step} total={route.steps.length} onCheckSign={openSignCheck} />
        <Toggle label="Simulated walk" checked={mode === "sim"} onChange={(on) => onMode(on ? "sim" : "gps")} />
        {hasAlternatives && (
          <Button variant="secondary" onClick={() => setRoutesOpen(true)}>
            Other routes
          </Button>
        )}
        <Button variant="ghost" onClick={() => onChangeOrigin()}>
          Change start
        </Button>
      </div>
      {hasAlternatives && (
        <OtherRoutesSheet
          route={route}
          open={routesOpen}
          onClose={() => setRoutesOpen(false)}
          onPick={(index) => {
            setRoutesOpen(false);
            onSwitchRoute(index);
          }}
        />
      )}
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
      <nav aria-label="Steps" className="flex gap-gutter-sm border-t border-outline-variant p-gutter-lg">
        <Button variant="secondary" className="flex-1" disabled={isFirstStep} onClick={() => onStep(stepIndex - 1)}>
          Back
        </Button>
        <Button className="flex-1" disabled={isLastStep} onClick={() => onStep(stepIndex + 1)}>
          Next
        </Button>
      </nav>
    </div>
  );
}
