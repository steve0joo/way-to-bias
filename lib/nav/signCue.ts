import type { RouteStep, StepKind } from "@/types/contracts";

export type SignCue = { actionEn?: string; exitKo?: string };

const EXIT_ACTION: Partial<Record<StepKind, string>> = {
  walk: "Enter at Exit",
  station_entrance: "Enter at Exit",
  exit: "Leave through Exit",
};

export function signCue(step: RouteStep): SignCue {
  const action = EXIT_ACTION[step.kind];
  if (!action || !step.exitNo || step.dataGaps.includes("exitNo")) return {};
  return { actionEn: `${action} ${step.exitNo}`, exitKo: `${step.exitNo}번 출구` };
}
