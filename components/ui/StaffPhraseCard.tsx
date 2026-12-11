"use client";

import { useState } from "react";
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
  return (
    <>
      {trigger === "button" ? (
        <Button variant="secondary" onClick={() => setOpen(true)}>
          Ask someone
        </Button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="min-h-touch w-full rounded-lg border border-outline-variant bg-surface-container px-gutter-lg py-gutter-md text-left"
        >
          <span className="block text-label-eyebrow font-bold uppercase tracking-wider text-on-surface-variant">
            Show to staff
          </span>
          <span lang="ko" className="block font-ko text-title-lg font-bold text-on-surface">{ko}</span>
          <span className="block text-body-sm text-on-surface-variant">{en}</span>
        </button>
      )}
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-section bg-background p-page-margin text-center"
        >
          <p lang="ko" className="font-ko text-staff font-bold leading-snug text-on-surface">{ko}</p>
          <p className="text-body-md text-on-surface-variant">{en}</p>
          <Button variant="secondary" onClick={() => setOpen(false)}>Close</Button>
        </div>
      )}
    </>
  );
}
