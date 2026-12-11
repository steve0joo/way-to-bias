import type { RouteStep } from "@/types/contracts";

type CellState = "done" | "current" | "todo";

const cellClass: Record<CellState, string> = {
  done: "h-1",
  current: "h-2",
  todo: "h-1 opacity-40",
};

function cellState(index: number, stepIndex: number): CellState {
  if (index < stepIndex) return "done";
  if (index === stepIndex) return "current";
  return "todo";
}

export function StepProgress({ steps, stepIndex }: { steps: RouteStep[]; stepIndex: number }) {
  return (
    <div
      role="progressbar"
      aria-label="Step progress"
      aria-valuemin={1}
      aria-valuemax={steps.length}
      aria-valuenow={stepIndex + 1}
      aria-valuetext={`Step ${stepIndex + 1} of ${steps.length}`}
      className="flex h-2 w-full items-center gap-gutter-xs"
    >
      {steps.map((step, i) => {
        const state = cellState(i, stepIndex);
        const color = step.line?.color;
        return (
          <span
            key={step.index}
            data-state={state}
            className={`flex-1 rounded-full transition-opacity duration-120 ease-out ${color ? "" : "bg-primary"} ${cellClass[state]}`}
            style={color ? { backgroundColor: color } : undefined}
          />
        );
      })}
    </div>
  );
}
