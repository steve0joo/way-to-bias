import type { ReactNode } from "react";

/** 용도: 모든 화면 상단 공통 헤더. 카탈로그 app-header. DEMO 시계 뱃지는 만들지 않는다 (ADR-006). */
export function AppHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <header className="flex items-center justify-between gap-gutter-md bg-surface px-page-margin py-gutter-sm">
      <div>
        <p className="font-display text-title-md font-semibold text-on-surface">{title}</p>
        {subtitle && <p className="text-label-md text-on-surface-variant">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}
