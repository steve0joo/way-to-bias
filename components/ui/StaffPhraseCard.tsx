"use client";

import { useState } from "react";
import { Button } from "./Button";

export function StaffPhraseCard({ ko, en, trigger = "card" }: { ko: string; en: string; trigger?: "card" | "button" }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {trigger === "button" ? (
        <Button variant="secondary" className="border-transparent" onClick={() => setOpen(true)}>
          Ask staff
        </Button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="min-h-touch w-full rounded-lg border border-outline-variant bg-surface-container px-gutter-lg py-gutter-md text-left"
        >
          <span className="block text-label-eyebrow font-semibold uppercase tracking-wider text-on-surface-variant">
            Show to staff
          </span>
          <span lang="ko" className="block font-ko text-title-lg font-semibold text-on-surface">{ko}</span>
          <span className="block text-body-sm text-on-surface-variant">{en}</span>
        </button>
      )}
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-section bg-staff-bg p-page-margin text-center"
        >
          <p lang="ko" className="font-ko text-staff font-bold leading-snug text-staff-text">{ko}</p>
          <p className="text-body-md text-on-primary">{en}</p>
          <Button onClick={() => setOpen(false)}>Close</Button>
        </div>
      )}
    </>
  );
}
