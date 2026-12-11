"use client";

import { useEffect, useMemo, useRef } from "react";
import { KakaoMap } from "@/components/map/KakaoMap";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Toggle } from "@/components/ui/Toggle";
import { advanceByFix } from "@/lib/geo/advance";
import { useGeolocation } from "@/lib/geo/position";
import { routeSegments } from "@/lib/geo/segments";
import { useHeading } from "@/lib/heading/heading";
import type { MoveMode, Route } from "@/types/contracts";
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
};

function checkSignNotConnected() {}

export function NavigateScreen({ route, stepIndex, mode, onStep, onMode, onArrived, onChangeOrigin }: NavigateScreenProps) {
  const { fix, error } = useGeolocation(mode === "gps");
  const { headingDeg, needsPermission, requestPermission } = useHeading();
  const segments = useMemo(() => routeSegments(route), [route]);
  const anchors = useMemo(() => route.steps.map((s) => s.anchor), [route]);
  const arrivedRef = useRef(false);

  const step = route.steps[stepIndex];
  const isFirstStep = stepIndex === 0;
  const isLastStep = stepIndex >= route.steps.length - 1;

  useEffect(() => {
    if (!fix) return;
    const next = advanceByFix(route.steps, stepIndex, fix);
    if (next !== stepIndex) onStep(next);
  }, [fix, stepIndex, route.steps, onStep]);

  useEffect(() => {
    if (step.kind !== "arrive" || arrivedRef.current) return;
    arrivedRef.current = true;
    onArrived();
  }, [step.kind, onArrived]);

  const me = fix ? { position: fix.position, accuracyM: fix.accuracyM, headingDeg } : null;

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
        <StepCard step={step} total={route.steps.length} onCheckSign={checkSignNotConnected} />
        <Toggle label="Simulated walk" checked={mode === "sim"} onChange={(on) => onMode(on ? "sim" : "gps")} />
        <Button variant="ghost" onClick={() => onChangeOrigin()}>
          Change start
        </Button>
      </div>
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
