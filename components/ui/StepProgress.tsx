import type { ReactNode } from "react";

export function StepProgress({ current, total, label }: { current: number; total: number; label?: ReactNode }) {
  return (
    <div className="flex flex-col gap-gutter-md">
      <div className="flex items-center justify-between text-body-md font-semibold">
        <span>
          {current} / {total}
        </span>
        {label && <span className="flex items-center gap-gutter-sm">{label}</span>}
      </div>
      <div
        role="progressbar"
        aria-label="Steps"
        aria-valuemin={0}
        aria-valuenow={current}
        aria-valuemax={total}
        className="flex gap-gutter-xs"
      >
        {Array.from({ length: total }, (_, i) => (
          <span key={i} data-on={i < current} className="h-1 flex-1 rounded-full bg-current opacity-25 data-[on=true]:opacity-100" />
        ))}
      </div>
    </div>
  );
}
