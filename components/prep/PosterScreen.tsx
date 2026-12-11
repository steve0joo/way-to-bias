"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/Input";
import { PhotoButton } from "@/components/ui/PhotoButton";
import { ShieldIcon, SparkleIcon } from "@/components/ui/icons";
import { saveProfile } from "@/components/arrival/fanProfile";
import { requestNotices } from "@/components/arrival/officialNotices";
import { ApiRequestError, fetchApi } from "@/lib/http/fetchApi";
import { UNSUPPORTED_IMAGE_MESSAGE } from "@/lib/image/resize";
import { getVenue, VENUES } from "@/lib/venues";
import type { ApiError, FanProfile, ImageInput, PosterReadRequest, PosterReadResult, SeatType, VenueId } from "@/types/contracts";
import { preparePoster } from "./posterImage";
import { PosterStack } from "./PosterStack";
import { checkTicketLink, SUPPORTED_TICKET_SITES } from "./ticketLink";

export type PosterScreenProps = {
  onConfirmed(venueId: VenueId, poster: PosterReadResult, noticeUrl?: string): void;
};

type View =
  | { kind: "idle"; message?: string }
  | { kind: "reading"; from: "photo" | "link" }
  | { kind: "read"; poster: PosterReadResult }
  | { kind: "error"; error: ApiError["error"]; request: PosterReadRequest };

const SAMPLE_POSTER_URL = "/sample-poster.png";
const SAMPLE_CHIPS = ["KSPO DOME", "Sat, Dec 12", "NOVA9"];
const UNREADABLE_MESSAGE = {
  link: "Couldn't find the venue on this page.",
  photo: "Couldn't read the poster. Try a clearer photo.",
};
const READING_STATUS = { photo: "Reading your poster…", link: "Opening the ticket page…" };
const SITES_SENTENCE = `Works with ${SUPPORTED_TICKET_SITES.slice(0, -1).join(", ")} and ${SUPPORTED_TICKET_SITES.at(-1)} pages.`;

const showDate = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });

function formatPosterDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? isoDate : showDate.format(date);
}

function readChips(poster: PosterReadResult): string[] {
  const { venueText, dates, artist } = poster.extracted;
  return [venueText, dates[0] ? formatPosterDate(dates[0]) : null, artist].filter((v): v is string => Boolean(v));
}

export function PosterScreen({ onConfirmed }: PosterScreenProps) {
  const [view, setView] = useState<View>({ kind: "idle" });
  const [preview, setPreview] = useState<string>();
  const [noticeUrl, setNoticeUrl] = useState("");
  const [link, setLink] = useState("");
  const [linkOpen, setLinkOpen] = useState(false);
  const [profile, setProfile] = useState<FanProfile>({ seat: "unknown", goodsPreordered: null });

  useEffect(() => {
    return () => {
      if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const noticeCheck = checkTicketLink(noticeUrl);
  const noticeProblem = noticeCheck.kind === "problem" ? noticeCheck.message : null;
  const confirmedNoticeUrl = noticeCheck.kind === "ok" ? noticeCheck.url : undefined;

  const linkCheck = checkTicketLink(link);
  const linkProblem = linkCheck.kind === "problem" ? linkCheck.message : null;

  async function send(request: PosterReadRequest) {
    const from = "noticeUrl" in request ? "link" : "photo";
    setView({ kind: "reading", from });
    try {
      const poster = await fetchApi<PosterReadResult>("/api/poster", { method: "POST", body: request });
      if (poster.status === "unreadable") {
        setPreview(undefined);
        setView({ kind: "idle", message: UNREADABLE_MESSAGE[from] });
      } else {
        setView({ kind: "read", poster });
      }
    } catch (e) {
      const error: ApiError["error"] =
        e instanceof ApiRequestError ? e.error : { code: "INTERNAL", messageEn: "Something went wrong. Please try again.", retryable: true };
      setView({ kind: "error", error, request });
    }
  }

  function readLink(url: string) {
    setPreview(undefined);
    setNoticeUrl(url);
    void send({ noticeUrl: url });
  }

  function submitLink() {
    if (linkCheck.kind === "ok") readLink(linkCheck.url);
  }

  function onDroppedLink(text: string) {
    const check = checkTicketLink(text);
    if (check.kind === "ok") return readLink(check.url);
    setLink(text);
    setLinkOpen(true);
  }

  async function onFile(file: File) {
    setPreview(URL.createObjectURL(file));
    setView({ kind: "reading", from: "photo" });
    let image: ImageInput;
    try {
      image = await preparePoster(file);
    } catch {
      setPreview(undefined);
      setView({ kind: "idle", message: UNSUPPORTED_IMAGE_MESSAGE });
      return;
    }
    await send(image);
  }

  async function readSamplePoster() {
    setView({ kind: "reading", from: "photo" });
    try {
      const res = await fetch(SAMPLE_POSTER_URL);
      if (!res.ok) throw new Error(String(res.status));
      const blob = await res.blob();
      await onFile(new File([blob], "sample-poster.png", { type: blob.type || "image/png" }));
    } catch {
      setView({ kind: "idle", message: "Couldn't load the sample poster." });
    }
  }

  function restart() {
    setPreview(undefined);
    setView({ kind: "idle" });
  }

  function confirm(venueId: VenueId, poster: PosterReadResult) {
    if (noticeProblem) return;
    saveProfile(venueId, profile);
    const { artist, eventTitle, dates } = poster.extracted;
    void requestNotices({
      venueId,
      ...(artist && { artist }),
      ...(eventTitle && { eventTitle }),
      dates,
      ...(confirmedNoticeUrl && { noticeUrl: confirmedNoticeUrl }),
    }).catch(() => undefined);
    onConfirmed(venueId, poster, confirmedNoticeUrl);
  }

  return (
    <section className="flex flex-col gap-section pb-section">
      <PosterStack
        chips={view.kind === "read" ? readChips(view.poster) : SAMPLE_CHIPS}
        chipsLabel={view.kind === "read" ? "Read from the poster" : undefined}
        previewSrc={view.kind === "idle" ? undefined : preview}
        status={view.kind === "reading" ? READING_STATUS[view.from] : undefined}
        onFile={(file) => void onFile(file)}
        onLink={onDroppedLink}
      />

      {view.kind === "idle" && (
        <>
          <div className="flex flex-col gap-gutter-md">
            <h1 className="font-display text-display-lg-mobile font-bold">
              <span className="block">Your concert, </span>
              <span className="block">from hotel to gate.</span>
            </h1>
            <p className="text-title-md font-normal text-on-surface-variant">
              Snap your Korean poster once. We keep your venue and show, and use them at every step.
            </p>
          </div>
          {view.message && (
            <p role="status" className="rounded-md bg-surface-high px-gutter-lg py-gutter-md text-body-md">
              {view.message}
            </p>
          )}
          <div className="flex flex-col gap-gutter-md">
            <PhotoButton
              source="camera"
              label="Scan your poster"
              onFile={(file) => void onFile(file)}
              className="rounded-lg py-gutter-md text-title-md shadow-lg shadow-primary-container/30"
            />
            <div className="grid grid-cols-2 gap-gutter-md">
              <PhotoButton
                source="library"
                variant="soft"
                label="Choose a photo"
                onFile={(file) => void onFile(file)}
                className="whitespace-nowrap rounded-lg px-gutter-md py-gutter-sm"
              />
              <Button
                variant="soft"
                onClick={() => void readSamplePoster()}
                className="flex items-center justify-center gap-gutter-sm whitespace-nowrap rounded-lg px-gutter-md py-gutter-sm"
              >
                <SparkleIcon className="size-5 shrink-0" />
                Sample poster
              </Button>
            </div>
          </div>
          {linkOpen ? (
            <form
              className="flex flex-col gap-gutter-sm"
              onSubmit={(e) => {
                e.preventDefault();
                submitLink();
              }}
            >
              <Input
                label="Or paste a ticket link"
                value={link}
                onChange={setLink}
                inputMode="url"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                enterKeyHint="go"
                autoFocus
                placeholder="nol.yanolja.com/ticket/products/…"
              />
              <p className="text-body-sm text-on-surface-variant">{SITES_SENTENCE}</p>
              {linkProblem && <p className="text-body-sm font-semibold text-error">{linkProblem}</p>}
              <Button type="submit" disabled={linkCheck.kind !== "ok"}>
                Use this link
              </Button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setLinkOpen(true)}
              className="min-h-touch self-center text-body-md font-semibold text-primary underline-offset-4 hover:underline"
            >
              Have a ticket link?
            </button>
          )}
          <p className="flex items-center justify-center gap-gutter-xs text-body-sm text-on-surface-variant">
            <ShieldIcon className="size-4 shrink-0" />
            No sign-up. Photos are read and not stored.
          </p>
        </>
      )}

      {view.kind === "error" && (
        <ErrorState message={view.error.messageEn} staffPhrase={view.error.staffPhrase} onRetry={() => void send(view.request)} />
      )}
      {view.kind === "read" && (
        <PosterResult
          poster={view.poster}
          ticketInfo={<TicketInfo profile={profile} onChange={setProfile} />}
          noticeUrl={noticeUrl}
          noticeProblem={noticeProblem}
          onNoticeUrl={setNoticeUrl}
          onConfirm={confirm}
          onRestart={restart}
        />
      )}
    </section>
  );
}

function PosterResult({
  poster,
  ticketInfo,
  noticeUrl,
  noticeProblem,
  onNoticeUrl,
  onConfirm,
  onRestart,
}: {
  poster: PosterReadResult;
  ticketInfo: React.ReactNode;
  noticeUrl: string;
  noticeProblem: string | null;
  onNoticeUrl(v: string): void;
  onConfirm(venueId: VenueId, poster: PosterReadResult): void;
  onRestart(): void;
}) {

  const venue = poster.venueId ? getVenue(poster.venueId) : undefined;
  const noticeField = (
    <div className="flex flex-col gap-gutter-xs">
      <Input
        label="Ticket page link (optional)"
        value={noticeUrl}
        onChange={onNoticeUrl}
        inputMode="url"
        placeholder="https://nol.yanolja.com/ticket/products/…"
      />
      {noticeProblem && <p className="text-body-sm text-error">{noticeProblem}</p>}
    </div>
  );

  return (
    <div className="flex flex-col gap-gutter-md">
      <Extracted poster={poster} />
      <p className="text-body-md text-on-surface-variant">{poster.evidenceEn}</p>

      {poster.status === "matched" && venue && (
        <>
          <Card className="flex flex-col gap-gutter-xs bg-surface-high">
            <p className="text-title-md">{venue.name.en}</p>
            <p className="text-body-md">{venue.name.ko}</p>
            <p className="text-body-sm text-on-surface-variant">{venue.address.en}</p>
          </Card>
          <p className="text-body-md font-semibold">Is this your venue?</p>
          {ticketInfo}
          {noticeField}
          <Button onClick={() => onConfirm(venue.id, poster)} disabled={Boolean(noticeProblem)}>Confirm</Button>
          <Button variant="ghost" onClick={onRestart}>Try another poster</Button>
        </>
      )}

      {poster.status === "needs_confirmation" && (
        <>
          <p className="text-body-md font-semibold">Which venue is it?</p>
          {ticketInfo}
          {noticeField}
          {poster.candidates.map((id) => {
            const v = getVenue(id);
            return (
              <Button key={id} variant="secondary" onClick={() => onConfirm(id, poster)} disabled={Boolean(noticeProblem)}>
                {v?.name.en ?? id}
              </Button>
            );
          })}
          <Button variant="ghost" onClick={onRestart}>None of these</Button>
        </>
      )}

      {poster.status === "unsupported_venue" && (
        <>
          <p className="text-body-md font-semibold">This venue isn&apos;t supported yet.</p>
          <p className="text-body-sm text-on-surface-variant">Supported venues: {VENUES.map((v) => v.name.en).join(", ")}</p>
          <Button variant="ghost" onClick={onRestart}>Try another poster</Button>
        </>
      )}
    </div>
  );
}

function Extracted({ poster }: { poster: PosterReadResult }) {
  const { artist, eventTitle, dates, venueText } = poster.extracted;
  const rows: [string, string | null][] = [
    ["Artist", artist],
    ["Show", eventTitle],
    ["Dates", dates.length ? dates.join(", ") : null],
    ["Venue on poster", venueText],
  ];
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-gutter-md gap-y-gutter-xs text-body-sm">
      {rows
        .filter(([, v]) => v)
        .map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-on-surface-variant">{k}</dt>
            <dd className="text-on-surface">{v}</dd>
          </div>
        ))}
      {poster.ignoredInstructions.map((text) => (
        <div key={text} className="col-span-2 flex items-center gap-gutter-sm">
          <Badge tone="warning">Ignored</Badge>
          <span className="text-on-surface-variant">{text}</span>
        </div>
      ))}
    </dl>
  );
}

const SEATS: [SeatType, string][] = [
  ["standing", "Standing"],
  ["reserved", "Reserved seat"],
  ["unknown", "Not sure"],
];
const GOODS: [boolean, string][] = [
  [true, "I pre-ordered MD"],
  [false, "No pre-order"],
];

function TicketInfo({ profile, onChange }: { profile: FanProfile; onChange(p: FanProfile): void }) {
  return (
    <div className="flex flex-col gap-gutter-sm">
      <p className="text-body-sm text-on-surface-variant">Your ticket (optional, kept on this phone)</p>
      <div className="flex flex-wrap gap-gutter-xs">
        {SEATS.map(([seat, label]) => (
          <Button
            key={seat}
            variant={profile.seat === seat ? "primary" : "secondary"}
            aria-pressed={profile.seat === seat}
            onClick={() => onChange({ ...profile, seat })}
          >
            {label}
          </Button>
        ))}
      </div>
      <div className="flex flex-wrap gap-gutter-xs">
        {GOODS.map(([preordered, label]) => (
          <Button
            key={label}
            variant={profile.goodsPreordered === preordered ? "primary" : "secondary"}
            aria-pressed={profile.goodsPreordered === preordered}
            onClick={() => onChange({ ...profile, goodsPreordered: preordered })}
          >
            {label}
          </Button>
        ))}
      </div>
    </div>
  );
}
