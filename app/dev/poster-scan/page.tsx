"use client";

import { useEffect, useRef, useState } from "react";
import matched from "@/mocks/poster.matched.json";
import unreadable from "@/mocks/poster.unreadable.json";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { PosterScan, type PosterScanFields } from "@/components/ui/PosterScan";
import { Tabs } from "@/components/ui/Tabs";
import { Toggle } from "@/components/ui/Toggle";
import { UploadDropzone } from "@/components/ui/UploadDropzone";

type Source = "photo" | "link";
type Outcome = "all" | "some" | "none";

const OUTCOMES: Record<Outcome, PosterScanFields> = {
  all: matched.extracted,
  some: { ...matched.extracted, artist: null, dates: [] },
  none: unreadable.extracted,
};

const READING_MS = 3000;

export default function PosterScanDevPage() {
  const [source, setSource] = useState<Source>("photo");
  const [photoSrc, setPhotoSrc] = useState<string>();
  const [linkImage, setLinkImage] = useState("");
  const [outcome, setOutcome] = useState<Outcome>("all");
  const [auto, setAuto] = useState(true);
  const [run, setRun] = useState(0);
  const [extracted, setExtracted] = useState<PosterScanFields | null>(null);
  const [revealedAt, setRevealedAt] = useState<string>();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(
    () => () => {
      if (photoSrc) URL.revokeObjectURL(photoSrc);
    },
    [photoSrc],
  );

  const imageSrc =
    source === "photo" ? photoSrc : linkImage.trim() || undefined;

  function start() {
    clearTimeout(timer.current);
    setExtracted(null);
    setRevealedAt(undefined);
    setRun((n) => n + 1);
    if (auto)
      timer.current = setTimeout(
        () => setExtracted(OUTCOMES[outcome]),
        READING_MS,
      );
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-section p-page-margin md:flex-row md:items-start">
      <section className="flex w-full max-w-sm flex-col gap-section">
        <h1 className="font-display text-headline-md font-bold">
          Poster scan (dev)
        </h1>

        <PosterScan
          key={run}
          source={source}
          imageSrc={imageSrc}
          extracted={extracted}
          onRevealed={() => setRevealedAt(new Date().toLocaleTimeString())}
        />
        <p className="text-body-sm text-on-surface-variant">
          {revealedAt
            ? `onRevealed fired at ${revealedAt}. The result screen would open now.`
            : extracted
              ? "Revealing fields…"
              : "Waiting for the read result…"}
        </p>
      </section>

      <Card className="flex w-full max-w-sm flex-col gap-gutter-lg md:sticky md:top-page-margin">
        <Tabs
          value={source}
          onChange={(id) => setSource(id as Source)}
          items={[
            { id: "photo", label: "Photo" },
            { id: "link", label: "Ticket link" },
          ]}
        />
        {source === "photo" ? (
          <UploadDropzone
            label="Pick a poster photo (stays in this tab)"
            onFile={(file) => setPhotoSrc(URL.createObjectURL(file))}
          />
        ) : (
          <Input
            label="Poster image URL from the ticket page (og:image)"
            value={linkImage}
            onChange={setLinkImage}
            inputMode="url"
            placeholder="https://ticketimage.interpark.com/…"
          />
        )}
        <Tabs
          value={outcome}
          onChange={(id) => setOutcome(id as Outcome)}
          items={[
            { id: "all", label: "All read" },
            { id: "some", label: "Some missing" },
            { id: "none", label: "Nothing read" },
          ]}
        />
        <Toggle
          label="Result arrives by itself"
          description={`${READING_MS / 1000}s after Start`}
          checked={auto}
          onChange={setAuto}
        />
        <Button onClick={start}>Start reading</Button>
        <Button
          variant="secondary"
          disabled={extracted !== null}
          onClick={() => setExtracted(OUTCOMES[outcome])}
        >
          Result arrives now
        </Button>
      </Card>
    </main>
  );
}
