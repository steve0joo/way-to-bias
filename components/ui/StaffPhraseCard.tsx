"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "./Button";

const GROW_MS = 300;
const SHRINK_MS = 180;

type Phase = "closed" | "growing" | "open" | "shrinking";

function prefersMotion() {
  return typeof window.matchMedia === "function" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function cardTransform(card: HTMLElement | null) {
  const rect = card?.getBoundingClientRect();
  const width = window.innerWidth || 1;
  const height = window.innerHeight || 1;
  if (!rect) return "scale(0.9)";
  return `translate3d(${rect.left}px, ${rect.top}px, 0) scale(${Math.max(rect.width / width, 0.01)}, ${Math.max(rect.height / height, 0.01)})`;
}

function ExpandIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 3h6v6M21 3l-7 7M9 21H3v-6M3 21l7-7" />
    </svg>
  );
}

export function StaffPhraseCard({ ko, en, trigger = "card" }: { ko: string; en: string; trigger?: "card" | "button" }) {
  const [phase, setPhase] = useState<Phase>("closed");
  const [from, setFrom] = useState("");
  const cardRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(false);
  const animated = phase !== "closed" && from !== "";

  useEffect(() => {
    if (phase === "growing") {
      const timer = window.setTimeout(() => setPhase("open"), 20);
      return () => window.clearTimeout(timer);
    }
    if (phase === "shrinking") {
      const timer = window.setTimeout(() => setPhase("closed"), SHRINK_MS);
      return () => window.clearTimeout(timer);
    }
    if (phase === "closed" && wasOpenRef.current) {
      wasOpenRef.current = false;
      openerRef.current?.focus();
    }
  }, [phase]);

  useEffect(() => {
    if (phase === "growing" || phase === "open") closeRef.current?.focus();
  }, [phase]);

  function open() {
    wasOpenRef.current = true;
    if (prefersMotion()) {
      setFrom(cardTransform(cardRef.current));
      setPhase("growing");
    } else {
      setFrom("");
      setPhase("open");
    }
  }

  function close() {
    if (phase === "closed" || phase === "shrinking") return;
    if (from) {
      setFrom(cardTransform(cardRef.current));
      setPhase("shrinking");
    } else {
      setPhase("closed");
    }
  }

  useEffect(() => {
    if (phase === "closed") return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  const expanded = phase === "open";
  return (
    <>
      {trigger === "button" ? (
        <Button ref={openerRef} variant="tonal" size="xs" onClick={open}>
          Ask staff
        </Button>
      ) : (
        <div ref={cardRef} className="flex w-full overflow-hidden rounded-md border border-outline-variant bg-surface-container">
          <div className="min-w-0 flex-1 px-gutter-md py-gutter-md">
            <span className="block text-label-eyebrow font-semibold uppercase tracking-wider text-on-surface-variant">Show to staff</span>
            <span lang="ko" className="mt-gutter-xs block font-ko text-title-md font-bold text-on-surface">{ko}</span>
            <span className="mt-gutter-xs block text-label-md text-on-surface-variant">{en}</span>
          </div>
          <button
            ref={openerRef}
            type="button"
            aria-label={`Full screen: ${en}`}
            onClick={open}
            className="group/rail flex w-14 shrink-0 flex-col items-center justify-center gap-gutter-xs bg-primary text-primary-container transition-[background-color,scale] duration-120 ease-out select-none hover:bg-primary/85 active:scale-95 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-primary-container"
          >
            <ExpandIcon />
            <span className="px-gutter-xs text-center text-label-eyebrow font-bold uppercase leading-tight">Full screen</span>
          </button>
        </div>
      )}
      {phase !== "closed" && (
        <div
          role="dialog"
          aria-modal="true"
          style={
            animated
              ? {
                  transformOrigin: "top left",
                  transform: expanded ? "none" : from,
                  borderRadius: expanded ? "0" : "var(--radius-md)",
                  transition:
                    phase === "shrinking"
                      ? `transform ${SHRINK_MS}ms var(--ease-surface-exit), border-radius ${SHRINK_MS}ms var(--ease-surface-exit), opacity ${SHRINK_MS}ms var(--ease-surface-exit)`
                      : `transform ${GROW_MS}ms var(--ease-surface-enter), border-radius ${GROW_MS}ms var(--ease-surface-enter)`,
                  opacity: phase === "shrinking" ? 0 : 1,
                }
              : undefined
          }
          className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-section overflow-hidden bg-staff-bg p-page-margin text-center"
        >
          <div className={`flex flex-col items-center gap-section transition-opacity duration-200 ${animated && !expanded ? "opacity-0" : "opacity-100"}`}>
            <p lang="ko" className="font-ko text-staff font-bold leading-snug text-staff-text">{ko}</p>
            <p className="text-body-md text-on-primary">{en}</p>
            <Button ref={closeRef} onClick={close}>
              Close
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
