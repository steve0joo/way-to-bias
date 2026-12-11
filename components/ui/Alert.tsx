import type { ReactNode } from "react";

/** 용도: 한 줄 안내·팁 ("Location is off" 등). 카탈로그 alert-info / alert-venue-tip. */
export function Alert({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div role="note" className="rounded-lg border border-outline-variant bg-surface-container p-gutter-lg">
      <p className="text-body-md font-semibold text-on-surface">{title}</p>
      {children && <p className="mt-gutter-xs text-body-sm text-on-surface-variant">{children}</p>}
    </div>
  );
}
