"use client";

import { useId, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { Button } from "./Button";

export function StaffPhraseCard({
  ko,
  en,
  trigger = "card",
}: {
  ko: string;
  en: string;
  trigger?: "card" | "button";
}) {
  const [open, setOpen] = useState(false);
  const returnFocusTo = useRef<HTMLElement | null>(null);
  const enId = useId();

  function show(event: MouseEvent<HTMLButtonElement>) {
    returnFocusTo.current = event.currentTarget;
    setOpen(true);
  }

  function hide() {
    setOpen(false);
    returnFocusTo.current?.focus();
  }

  function onDialogKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      hide();
    } else if (event.key === "Tab") {
      event.preventDefault();
    }
  }

  return (
    <>
      {trigger === "button" ? (
        <Button variant="secondary" onClick={show}>
          Ask someone
        </Button>
      ) : (
        <button
          type="button"
          onClick={show}
          className="min-h-touch w-full rounded-lg border border-outline-variant bg-surface-container px-gutter-lg py-gutter-md text-start"
        >
          <span className="block text-label-eyebrow font-bold uppercase tracking-wider text-on-surface-variant">
            Show to staff
          </span>
          <span lang="ko" className="block font-ko text-title-lg font-bold text-on-surface break-keep">{ko}</span>
          <span className="block text-body-sm text-on-surface-variant text-pretty">{en}</span>
        </button>
      )}
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={enId}
          onKeyDown={onDialogKeyDown}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-section overflow-y-auto overscroll-contain bg-background p-page-margin text-center"
        >
          <p lang="ko" className="font-ko text-staff font-bold leading-snug text-on-surface break-keep">{ko}</p>
          <p id={enId} className="text-body-md text-on-surface-variant text-pretty">{en}</p>
          <Button variant="secondary" className="w-full" autoFocus onClick={hide}>Close</Button>
        </div>
      )}
    </>
  );
}
