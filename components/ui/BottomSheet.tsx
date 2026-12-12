import type { ReactNode } from "react";

/** 용도: 아래에서 올라오는 시트 (표지판 판정 S1, 알림 상세). 카탈로그 gps-bottom-sheet. */
export function BottomSheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40 flex items-end bg-scrim">
      <div role="dialog" aria-modal="true" aria-label={title} className="max-h-[85vh] w-full overflow-y-auto rounded-t-screen bg-surface-container p-section pb-sheet-bottom">
        <div className="mb-gutter-lg flex items-center justify-between">
          <h2 className="font-display text-title-lg font-semibold text-on-surface">{title}</h2>
          <button type="button" onClick={onClose} className="min-h-touch px-gutter-md text-body-md font-medium text-primary">Close</button>
        </div>
        {children}
      </div>
    </div>
  );
}
