"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { PosterReadResult } from "@/types/contracts";

export type PosterScanFields = PosterReadResult["extracted"];

type FieldKey = "artist" | "show" | "dates" | "venue";

export const POSTER_SCAN_STEP_MS = 420;
export const POSTER_SCAN_HOLD_MS = 900;
export const POSTER_SCAN_ANNOUNCE_MS = 100;

const PENDING_TEXT = "Reading…";

const FIELD_ORDER: { key: FieldKey; label: string }[] = [
  { key: "artist", label: "Artist" },
  { key: "show", label: "Show" },
  { key: "dates", label: "Dates" },
  { key: "venue", label: "Venue" },
];

const COPY = {
  photo: { heading: "Reading your poster", hint: "Only what's printed on it counts", missing: "Not on the poster", done: "Finished reading your poster" },
  link: { heading: "Reading the ticket page", hint: "Only what's written on it counts", missing: "Not on the page", done: "Finished reading the ticket page" },
};

function fieldValue(fields: PosterScanFields, key: FieldKey): string | null {
  if (key === "artist") return fields.artist;
  if (key === "show") return fields.eventTitle;
  if (key === "dates") return fields.dates.length ? fields.dates.join(", ") : null;
  return fields.venueText;
}

function prefersReducedMotion() {
  return typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function useAnnouncerReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), POSTER_SCAN_ANNOUNCE_MS);
    return () => clearTimeout(timer);
  }, []);
  return ready;
}

function useReveal(extracted: PosterScanFields | null, onRevealed?: () => void) {
  const [progress, setProgress] = useState<{ of: PosterScanFields | null; count: number }>({ of: null, count: 0 });
  const count = extracted && progress.of === extracted ? progress.count : 0;
  const total = FIELD_ORDER.length;
  const onRevealedRef = useRef(onRevealed);

  useEffect(() => {
    onRevealedRef.current = onRevealed;
  }, [onRevealed]);

  useEffect(() => {
    if (!extracted) return;
    if (count < total) {
      const reduced = prefersReducedMotion();
      const timer = setTimeout(
        () => setProgress({ of: extracted, count: reduced ? total : count + 1 }),
        reduced ? 0 : POSTER_SCAN_STEP_MS,
      );
      return () => clearTimeout(timer);
    }
    const timer = setTimeout(() => onRevealedRef.current?.(), POSTER_SCAN_HOLD_MS);
    return () => clearTimeout(timer);
  }, [extracted, count, total]);

  return { count, total, done: Boolean(extracted) && count === total };
}

export function PosterScan({
  source,
  imageSrc,
  extracted,
  onRevealed,
}: {
  source: "photo" | "link";
  imageSrc?: string;
  extracted: PosterScanFields | null;
  onRevealed?: () => void;
}) {
  const copy = COPY[source];
  const { count, total, done } = useReveal(extracted, onRevealed);
  const [failedSrc, setFailedSrc] = useState<string>();
  const showImage = imageSrc && imageSrc !== failedSrc;
  const isRevealed = (key: FieldKey) => FIELD_ORDER.findIndex((f) => f.key === key) < count;
  const missing = (key: FieldKey) => isRevealed(key) && extracted !== null && fieldValue(extracted, key) === null;
  const headingId = useId();
  const announcerReady = useAnnouncerReady();

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-section">
      <p role="status" className="sr-only">
        {announcerReady ? (done ? copy.done : copy.heading) : ""}
      </p>
      <div aria-hidden className="relative mx-auto aspect-3/4 w-full overflow-hidden rounded-lg bg-surface-lowest shadow-2xl shadow-surface-lowest">
        {showImage ? (
          <ScannedImage src={imageSrc} developed={count / total} onError={() => setFailedSrc(imageSrc)} />
        ) : (
          <BlankPoster isRevealed={isRevealed} missing={missing} />
        )}
        <div className="scanlines absolute inset-0" />
        {!done && (
          <div className="absolute inset-0 animate-scan-beam motion-reduce:hidden">
            <div className="h-1/8 bg-linear-to-b from-transparent via-primary-container/70 to-transparent backdrop-brightness-150" />
          </div>
        )}
        <Corners />
      </div>
      <div aria-busy={!done} className="flex flex-col gap-gutter-lg rounded-xl bg-surface-low p-section">
        <div className="flex flex-col gap-gutter-xs">
          <h2 id={headingId} className="font-display text-headline-md font-bold">{copy.heading}</h2>
          <p className="text-body-md text-on-surface-variant">{copy.hint}</p>
        </div>
        <dl className="grid grid-cols-[auto_1fr] items-center gap-x-gutter-lg gap-y-gutter-md text-body-sm">
          {FIELD_ORDER.map(({ key, label }) => (
            <FieldRow
              key={key}
              id={key}
              label={label}
              value={extracted && isRevealed(key) ? (fieldValue(extracted, key) ?? null) : undefined}
              missingText={copy.missing}
            />
          ))}
        </dl>
      </div>
    </section>
  );
}

function FieldRow({ id, label, value, missingText }: { id: FieldKey; label: string; value: string | null | undefined; missingText: string }) {
  const pending = value === undefined;
  return (
    <div className="contents">
      <dt className="text-on-surface-variant">{label}</dt>
      <dd className="min-h-5">
        <span data-testid={`poster-scan-${id}`} className={pending ? "hidden" : `block animate-field-in ${value === null ? "text-outline" : "text-on-surface"}`}>
          {pending ? "" : (value ?? missingText)}
        </span>
        {pending && (
          <>
            <span className="sr-only">{PENDING_TEXT}</span>
            <span aria-hidden className="block h-4 w-2/3 animate-pulse rounded-sm bg-surface-high" />
          </>
        )}
      </dd>
    </div>
  );
}

function ScannedImage({ src, developed, onError }: { src: string; developed: number; onError: () => void }) {
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- the poster is a local photo or a ticket-site image, not a static asset */}
      <img src={src} alt="" onError={onError} className="absolute inset-0 size-full object-cover opacity-40 grayscale" />
      {/* eslint-disable-next-line @next/next/no-img-element -- same image, revealed in color as fields are read */}
      <img
        src={src}
        alt=""
        className="absolute inset-0 size-full object-cover transition-[clip-path] duration-500 ease-surface-enter"
        style={{ clipPath: `inset(0 0 ${Math.round((1 - developed) * 100)}% 0)` }}
      />
    </>
  );
}

function BlankPoster({ isRevealed, missing }: { isRevealed: (key: FieldKey) => boolean; missing: (key: FieldKey) => boolean }) {
  const block = (key: FieldKey, size: string) => {
    const tone = missing(key)
      ? "border border-dashed border-outline-variant"
      : isRevealed(key)
        ? "bg-primary/70"
        : "animate-pulse bg-surface-high/70";
    return <div className={`rounded-sm transition-colors duration-500 ${size} ${tone}`} />;
  };
  return (
    <div data-testid="poster-scan-placeholder" className="absolute inset-0 flex flex-col">
      <div className="relative flex animate-poster-band items-center justify-between overflow-hidden bg-linear-to-r from-surface-lowest via-secondary-container/40 to-primary-container/40 px-section">
        <div className="absolute top-1/2 -right-1/4 aspect-square w-3/4 rounded-full border border-on-surface/10" />
        {block("dates", "h-2 w-1/3")}
        {block("venue", "h-2 w-1/6")}
      </div>
      <div className="flex flex-1 flex-col justify-center gap-gutter-md px-section">
        {block("artist", "h-8 w-3/4")}
        {block("show", "h-4 w-2/3")}
      </div>
    </div>
  );
}

function Corners() {
  const corner = "absolute size-8 border-on-surface";
  return (
    <>
      <span className={`${corner} top-gutter-sm left-gutter-sm rounded-tl-md border-t-2 border-l-2`} />
      <span className={`${corner} top-gutter-sm right-gutter-sm rounded-tr-md border-t-2 border-r-2`} />
      <span className={`${corner} bottom-gutter-sm left-gutter-sm rounded-bl-md border-b-2 border-l-2`} />
      <span className={`${corner} right-gutter-sm bottom-gutter-sm rounded-br-md border-r-2 border-b-2`} />
    </>
  );
}
