"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { KakaoMap } from "@/components/map/KakaoMap";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { Toggle } from "@/components/ui/Toggle";
import { advanceByFix } from "@/lib/geo/advance";
import { useGeolocation } from "@/lib/geo/position";
import { routeSegments } from "@/lib/geo/segments";
import { useHeading } from "@/lib/heading/heading";
import { simulate, type SimFrame } from "@/lib/sim/simulate";
import type { MoveMode, Route, SignCheckResult } from "@/types/contracts";
import { getVenue } from "@/lib/venues";
import { PayGuideSheet } from "./PayGuideSheet";
import { RouteOverview } from "./RouteOverview";
import { RoutePick } from "./RoutePick";
import { shortVenueName } from "./routeSummary";
import { SignCheckSheet } from "./SignCheckSheet";
import { StepBand, StepFoot, StepNav } from "./StepCard";
import { StepScene, type SceneView } from "./StepScene";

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
type Stage = "pick" | "overview" | "guide";

function MoreIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="currentColor">
      <circle cx="5" cy="12" r="2" />
      <circle cx="12" cy="12" r="2" />
      <circle cx="19" cy="12" r="2" />
    </svg>
  );
}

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
  const [stage, setStage] = useState<Stage>(stepIndex === 0 ? "pick" : "guide");
  const [pickFromGuide, setPickFromGuide] = useState(false);
  const [routeOrder] = useState(() => [route.id, ...(route.alternatives ?? []).map((r) => r.id)]);
  const guiding = stage === "guide";
  const { fix } = useGeolocation(stage !== "pick" && mode === "gps");
  const { headingDeg, needsPermission, requestPermission } = useHeading();
  const segments = useMemo(() => routeSegments(route), [route]);
  const anchors = useMemo(() => route.steps.map((s) => s.anchor), [route]);
  const arrivedRef = useRef(false);
  const [sim, setSim] = useState<SimState | null>(null);
  const [sheetStep, setSheetStep] = useState<number | null>(null);
  const [payStep, setPayStep] = useState<number | null>(null);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [viewChoice, setViewChoice] = useState<{ step: number; view: SceneView } | null>(null);
  const lastSignResultRef = useRef<SignCheckResult | null>(null);
  const onStepRef = useRef(onStep);

  useEffect(() => {
    onStepRef.current = onStep;
  }, [onStep]);

  const step = route.steps[stepIndex];
  const isLastStep = stepIndex >= route.steps.length - 1;

  useEffect(() => {
    if (!fix || !guiding) return;
    const next = advanceByFix(route.steps, stepIndex, fix);
    if (next !== stepIndex) onStep(next);
  }, [fix, guiding, stepIndex, route.steps, onStep]);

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

  function changeMode(sim: boolean) {
    if (sim) setViewChoice({ step: stepIndex, view: "map" });
    onMode(sim ? "sim" : "gps");
  }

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

  const destinationEn = shortVenueName(route.destination?.label.en ?? getVenue(route.venueId)?.name.en ?? "the venue");

  if (stage === "pick") {
    return (
      <RoutePick
        route={route}
        order={routeOrder}
        destinationEn={destinationEn}
        onSee={() => setStage("overview")}
        onChangeOrigin={onChangeOrigin}
        onSwitchRoute={(index) => {
          setPickFromGuide(false);
          onSwitchRoute(index);
        }}
        onBack={pickFromGuide ? () => setStage("guide") : undefined}
      />
    );
  }

  if (stage === "overview") {
    return (
      <RouteOverview
        route={route}
        destinationEn={destinationEn}
        map={<KakaoMap segments={segments} anchors={anchors} currentAnchor={stepIndex} me={me} fit="route" />}
        onStart={() => {
          setPickFromGuide(false);
          setStage("guide");
        }}
        onBack={() => setStage("pick")}
      />
    );
  }

  return (
    <div className="flex h-full flex-col">
      <StepBand step={step} total={route.steps.length} />
      <div className="flex min-h-0 flex-1 flex-col gap-gutter-md overflow-y-auto pb-gutter-md pt-gutter-md">
        <div className="flex min-h-80 flex-auto shrink-0 flex-col px-gutter-md">
          <StepScene
            step={step}
            view={viewChoice?.step === stepIndex ? viewChoice.view : mode === "sim" ? "map" : "scene"}
            onView={(view) => setViewChoice({ step: stepIndex, view })}
            map={<KakaoMap segments={segments} anchors={anchors} currentAnchor={stepIndex} me={me} />}
          />
        </div>
        <StepFoot
          step={step}
          onHowToPay={() => setPayStep(stepIndex)}
          actions={
            <Button
              variant="tonal"
              aria-label="More"
              aria-haspopup="dialog"
              size="icon"
              onClick={() => setOptionsOpen(true)}
            >
              <MoreIcon />
            </Button>
          }
        />
      </div>
      <StepNav
        nextDisabled={isLastStep}
        onBack={() => (stepIndex === 0 ? setStage("overview") : onStep(stepIndex - 1))}
        onNext={() => onStep(stepIndex + 1)}
      />
      <BottomSheet open={optionsOpen} onClose={() => setOptionsOpen(false)} title="Trip options">
        <div className="flex flex-col gap-gutter-md">
          <Toggle
            label="Simulated walk"
            description="Practice the route without moving"
            checked={mode === "sim"}
            onChange={(on) => {
              setOptionsOpen(false);
              changeMode(on);
            }}
          />
          {step.signCheck && (
            <Button
              variant="outline"
              onClick={() => {
                setOptionsOpen(false);
                openSignCheck();
              }}
            >
              Check a sign
            </Button>
          )}
          <Button
            variant="outline"
            onClick={() => {
              setOptionsOpen(false);
              setPickFromGuide(true);
              setStage("pick");
            }}
          >
            Routes
          </Button>
          {needsPermission && (
            <Button
              variant="outline"
              onClick={() => {
                setOptionsOpen(false);
                void requestPermission();
              }}
            >
              Enable compass
            </Button>
          )}
        </div>
      </BottomSheet>
      {payStep === stepIndex && (
        <PayGuideSheet
          open
          initialTopic={step.kind === "bus_board" ? "bus" : "which"}
          fareWon={route.summary.fareWon}
          onClose={() => setPayStep(null)}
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
    </div>
  );
}
