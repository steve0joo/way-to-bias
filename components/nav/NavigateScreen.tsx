"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { KakaoMap } from "@/components/map/KakaoMap";
import { Button } from "@/components/ui/Button";
import { Drawer } from "@/components/ui/Drawer";
import { StaffPhraseCard } from "@/components/ui/StaffPhraseCard";
import { Toggle } from "@/components/ui/Toggle";
import { advanceByFix } from "@/lib/geo/advance";
import { distanceM } from "@/lib/geo/geo";
import { useGeolocation } from "@/lib/geo/position";
import { routeSegments } from "@/lib/geo/segments";
import { useHeading } from "@/lib/heading/heading";
import { simulate, type SimFrame } from "@/lib/sim/simulate";
import type { MoveMode, Route, SignCheckResult } from "@/types/contracts";
import { GuideBanner } from "./GuideBanner";
import { RouteOverviewBody, RouteOverviewPeek, whyThisRoute } from "./RouteOverview";
import { SignCheckSheet } from "./SignCheckSheet";
import { StepDetails, StepPeek } from "./StepCard";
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
const MAP_FIT_EDGE_PX = 32;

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
  const [routeExpanded, setRouteExpanded] = useState(false);
  const [stepExpanded, setStepExpanded] = useState(false);
  const [expandedStepIndex, setExpandedStepIndex] = useState(stepIndex);
  const [routeDrawerHeight, setRouteDrawerHeight] = useState(0);
  const drawerLayerRef = useRef<HTMLDivElement>(null);
  const locationNoteId = useId();

  if (expandedStepIndex !== stepIndex) {
    setExpandedStepIndex(stepIndex);
    setStepExpanded(false);
  }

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

  useEffect(() => {
    const section = drawerLayerRef.current?.firstElementChild;
    if (guiding || routeExpanded || !section || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => setRouteDrawerHeight(section.getBoundingClientRect().height));
    observer.observe(section);
    return () => observer.disconnect();
  }, [guiding, routeExpanded]);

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

  const distanceToStepM = me ? distanceM(me.position, step.anchor) : null;
  const distanceLeftM = distanceToStepM !== null && Number.isFinite(distanceToStepM) ? distanceToStepM : null;
  const why = whyThisRoute(route, 1 + (route.alternatives?.length ?? 0));
  const fitPadding = useMemo(
    () => ({ top: MAP_FIT_EDGE_PX, right: MAP_FIT_EDGE_PX, bottom: routeDrawerHeight + MAP_FIT_EDGE_PX, left: MAP_FIT_EDGE_PX }),
    [routeDrawerHeight],
  );

  const locationOff = mode === "gps" && Boolean(error);
  const statusText = guiding ? `Step ${stepIndex + 1} of ${route.steps.length}: ${step.titleEn}` : "";

  return (
    <div className="relative h-full">
      <p role="status" aria-live="polite" className="sr-only">{statusText}</p>
      <div className="absolute inset-0 isolate">
        <KakaoMap
          key={view}
          segments={segments}
          anchors={anchors}
          currentAnchor={stepIndex}
          me={me}
          fit={guiding ? undefined : "route"}
          fitPadding={guiding ? undefined : fitPadding}
        />
      </div>
      {guiding && step.signCheck && (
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
      {guiding && (
        <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col gap-gutter-sm px-gutter-md pt-gutter-sm">
          <div className="pointer-events-auto">
            <GuideBanner
              steps={route.steps}
              stepIndex={stepIndex}
              distanceLeftM={distanceLeftM}
              onClose={closeGuide}
              onPickStep={onStep}
            />
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <div className="pointer-events-auto rounded-full border border-outline-variant *:rounded-full *:px-gutter-md">
              <Toggle label="Simulated walk" checked={mode === "sim"} onChange={(on) => onMode(on ? "sim" : "gps")} />
            </div>
            {needsPermission && (
              <Button variant="secondary" className="pointer-events-auto px-gutter-md" onClick={() => void requestPermission()}>
                Enable compass
              </Button>
            )}
          </div>
        </div>
      )}
      <div
        ref={drawerLayerRef}
        data-testid={guiding ? "guide-sheet" : undefined}
        className="pointer-events-none absolute inset-x-0 bottom-0 top-gutter-md flex flex-col justify-end *:pointer-events-auto"
      >
        {guiding ? (
          <Drawer
            key="step"
            label="Step"
            expanded={stepExpanded}
            onExpandedChange={setStepExpanded}
            peek={
              <div className="flex flex-col gap-gutter-md">
                <StepPeek step={step} distanceLeftM={distanceLeftM} />
                <div className="flex flex-col gap-gutter-xs">
                  {locationOff && (
                    <p id={locationNoteId} className="text-body-sm text-on-surface-variant">
                      Location is off
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-gutter-sm">
                    <StaffPhraseCard ko={step.staffPhrase.ko} en={step.staffPhrase.en} trigger="button" />
                    {locationOff && (
                      <Button variant="secondary" aria-describedby={locationNoteId} onClick={() => onMode("sim")}>
                        Try Simulated walk
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            }
            footer={
              <div className="flex flex-col gap-gutter-md">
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
            }
          >
            <div className="pt-gutter-md">
              <StepDetails step={step} onCheckSign={openSignCheck} />
            </div>
          </Drawer>
        ) : (
          <Drawer
            key="route"
            label="Route"
            expanded={routeExpanded}
            onExpandedChange={setRouteExpanded}
            peek={
              <div className="flex flex-col gap-gutter-md">
                <RouteOverviewPeek
                  route={route}
                  nowMs={nowMs}
                  onGuide={() => setView("guide")}
                  onChangeOrigin={onChangeOrigin}
                />
                {why && !routeExpanded && (
                  <p className="truncate text-body-md text-on-surface">
                    <span className="text-label-eyebrow font-semibold text-on-surface-variant">Why this route</span>
                    <span aria-hidden="true"> · </span>
                    <span className="font-semibold">{why.title}</span>
                  </p>
                )}
              </div>
            }
          >
            <div className="pt-gutter-md">
              <RouteOverviewBody route={route} nowMs={nowMs} onSwitchRoute={onSwitchRoute} />
            </div>
          </Drawer>
        )}
      </div>
    </div>
  );
}
