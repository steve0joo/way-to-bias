"use client";

import { useId, useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";

const DRAG_THRESHOLD_PX = 24;

export function Drawer({
  label,
  expanded,
  onExpandedChange,
  peek,
  children,
  footer,
}: {
  label: string;
  expanded: boolean;
  onExpandedChange(expanded: boolean): void;
  peek: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const bodyId = useId();
  const handleRef = useRef<HTMLButtonElement>(null);
  const dragStartY = useRef<number | null>(null);
  const ignoreNextClick = useRef(false);

  function setExpanded(next: boolean) {
    onExpandedChange(next);
    if (!next) handleRef.current?.focus();
  }

  function onPointerDown(event: PointerEvent<HTMLButtonElement>) {
    dragStartY.current = event.clientY;
    ignoreNextClick.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onPointerCancel() {
    dragStartY.current = null;
  }

  function onPointerUp(event: PointerEvent<HTMLButtonElement>) {
    const startY = dragStartY.current;
    dragStartY.current = null;
    if (startY === null) return;
    const deltaY = event.clientY - startY;
    if (deltaY < -DRAG_THRESHOLD_PX) {
      ignoreNextClick.current = true;
      setExpanded(true);
    } else if (deltaY > DRAG_THRESHOLD_PX) {
      ignoreNextClick.current = true;
      setExpanded(false);
    }
  }

  function onClick() {
    if (ignoreNextClick.current) {
      ignoreNextClick.current = false;
      return;
    }
    setExpanded(!expanded);
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== "Escape" || !expanded) return;
    setExpanded(false);
  }

  return (
    <section
      aria-label={label}
      onKeyDown={onKeyDown}
      className={`flex max-h-full flex-col rounded-t-xl bg-surface-container ${expanded ? "h-full" : ""}`}
    >
      <button
        ref={handleRef}
        type="button"
        aria-label={label}
        aria-expanded={expanded}
        aria-controls={bodyId}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onClick={onClick}
        className="flex min-h-touch w-full shrink-0 touch-none items-center justify-center"
      >
        <span aria-hidden="true" className="h-gutter-xs w-section rounded-sm bg-outline" />
      </button>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-page-margin pb-gutter-lg">
        {peek}
        <div id={bodyId} hidden={!expanded}>
          {children}
        </div>
      </div>
      {footer && (
        <div className="shrink-0 border-t border-outline-variant px-page-margin py-gutter-md">{footer}</div>
      )}
    </section>
  );
}
