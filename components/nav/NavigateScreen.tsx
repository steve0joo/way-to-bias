"use client";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { MoveMode, Route } from "@/types/contracts";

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

export function NavigateScreen({ route, stepIndex, onStep, onArrived }: NavigateScreenProps) {
  const step = route.steps[stepIndex];
  const isLastStep = stepIndex >= route.steps.length - 1;

  function next() {
    if (isLastStep) onArrived();
    else onStep(stepIndex + 1);
  }

  return (
    <Card className="flex flex-col gap-gutter-md">
      <p className="text-label-md text-on-surface-variant">
        Step {stepIndex + 1} of {route.steps.length}
      </p>
      <h1 className="text-title-lg">{step.titleEn}</h1>
      <p className="text-body-md">{step.instructionEn}</p>
      <Button onClick={next}>Next</Button>
    </Card>
  );
}
