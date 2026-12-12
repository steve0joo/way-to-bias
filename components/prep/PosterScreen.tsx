"use client";

import { useEffect, useId, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DisplayTitle } from "@/components/ui/DisplayTitle";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/Input";
import { ScreenBand } from "@/components/ui/ScreenBand";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/Card";
import { FieldDescription, FieldError } from "@/components/ui/Field";
import { CheckCircleIcon, ShieldIcon } from "@/components/ui/icons";
import { Separator } from "@/components/ui/Separator";
import { EMPTY_PROFILE, saveProfile } from "@/components/arrival/fanProfile";
import { requestNotices } from "@/components/arrival/officialNotices";
import { ApiRequestError, fetchApi } from "@/lib/http/fetchApi";
import { UNSUPPORTED_IMAGE_MESSAGE } from "@/lib/image/resize";
import { getVenue, VENUES } from "@/lib/venues";
import { concertFromPoster, concertKey } from "@/lib/venues/concert";
import type { ApiError, FanProfile, ImageInput, PosterReadRequest, PosterReadResult, VenueId } from "@/types/contracts";
import { preparePoster } from "./posterImage";
import { PosterStack } from "./PosterStack";
import { TicketInfo } from "./TicketInfo";
import { checkTicketLink, SUPPORTED_TICKET_SITES } from "./ticketLink";

export type PosterScreenProps = {
  onConfirmed(venueId: VenueId, poster: PosterReadResult, noticeUrl?: string): void;
};

type From = "photo" | "link";

type View =
  | { kind: "idle"; message?: string }
  | { kind: "reading"; from: From }
  | { kind: "read"; poster: PosterReadResult; fromLink: boolean }
  | { kind: "error"; error: ApiError["error"]; request: PosterReadRequest };

const UNREADABLE_MESSAGE: Record<From, string> = {
  link: "Couldn't find the venue on this page.",
  photo: "Couldn't read the poster. Try a clearer photo.",
};
const READING_STATUS: Record<From, string> = {
  photo: "Reading your poster…",
  link: "Opening the ticket page…",
};
const showDate = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });

function formatPosterDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? isoDate : showDate.format(date);
}

const SITES_SENTENCE = `Works with ${SUPPORTED_TICKET_SITES.slice(0, -1).join(", ")} and ${SUPPORTED_TICKET_SITES.at(-1)} pages.`;

export function PosterScreen({ onConfirmed }: PosterScreenProps) {
  const [view, setView] = useState<View>({ kind: "idle" });
  const [preview, setPreview] = useState<string>();
  const [noticeUrl, setNoticeUrl] = useState("");
  const [link, setLink] = useState("");
  const [profile, setProfile] = useState<FanProfile>(EMPTY_PROFILE);

  useEffect(() => {
    return () => {
      if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const noticeCheck = checkTicketLink(noticeUrl);
  const noticeProblem = noticeCheck.kind === "problem" ? noticeCheck.message : null;
  const confirmedNoticeUrl = noticeCheck.kind === "ok" ? noticeCheck.url : undefined;

  const sitesId = useId();
  const problemId = useId();
  const linkCheck = checkTicketLink(link);
  const linkProblem = linkCheck.kind === "problem" ? linkCheck.message : null;

  async function send(request: PosterReadRequest) {
    const from: From = "noticeUrl" in request ? "link" : "photo";
    setProfile(EMPTY_PROFILE);
    setNoticeUrl("noticeUrl" in request ? request.noticeUrl : "");
    setView({ kind: "reading", from });
    try {
      const poster = await fetchApi<PosterReadResult>("/api/poster", { method: "POST", body: request });
      if (poster.status === "unreadable") {
        setPreview(undefined);
        setView({ kind: "idle", message: UNREADABLE_MESSAGE[from] });
      } else {
        setView({ kind: "read", poster, fromLink: from === "link" });
      }
    } catch (e) {
      const error: ApiError["error"] =
        e instanceof ApiRequestError ? e.error : { code: "INTERNAL", messageEn: "Something went wrong. Please try again.", retryable: true };
      setView({ kind: "error", error, request });
    }
  }

  function readLink(url: string) {
    setPreview(undefined);
    void send({ noticeUrl: url });
  }

  function submitLink() {
    if (linkCheck.kind === "ok") readLink(linkCheck.url);
  }

  function onDroppedLink(text: string) {
    const check = checkTicketLink(text);
    if (check.kind === "ok") return readLink(check.url);
    setLink(text);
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

  function restart() {
    setPreview(undefined);
    setLink("");
    setView({ kind: "idle" });
  }

  function confirm(venueId: VenueId, poster: PosterReadResult) {
    if (noticeProblem) return;
    const concert = concertFromPoster(venueId, poster, confirmedNoticeUrl);
    saveProfile(concertKey(concert), profile);
    void requestNotices(concert).catch(() => undefined);
    onConfirmed(venueId, poster, confirmedNoticeUrl);
  }

  if (view.kind === "read") {
    return (
      <div className="flex flex-1 flex-col">
        <PosterResult
          poster={view.poster}
          fromLink={view.fromLink}
          posterImage={posterImageOf(view.poster, view.fromLink, preview)}
          ticketInfo={<TicketInfo profile={profile} onChange={setProfile} />}
          noticeUrl={noticeUrl}
          noticeProblem={noticeProblem}
          onNoticeUrl={setNoticeUrl}
          onConfirm={confirm}
          onRestart={restart}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-gutter-lg p-section">
      <PosterStack
        previewSrc={view.kind === "idle" ? undefined : preview}
        status={view.kind === "reading" ? READING_STATUS[view.from] : undefined}
        onFile={(file) => void onFile(file)}
        onLink={onDroppedLink}
      />
      {view.kind === "idle" && (
        <>
          <div className="flex flex-col gap-gutter-sm">
            <DisplayTitle>Find your venue</DisplayTitle>
            <p className="text-title-md font-normal text-on-surface-variant">
              Add your concert poster or paste a ticket link. We’ll find the venue and show you the way.
            </p>
          </div>
          {view.message && (
            <p role="status" className="rounded-lg bg-surface-low px-gutter-lg py-gutter-md text-body-md font-semibold">
              {view.message}
            </p>
          )}
          <Separator label="or" />
          <form
            className="flex flex-col gap-gutter-sm"
            onSubmit={(e) => {
              e.preventDefault();
              submitLink();
            }}
          >
            <Input
              label="Paste a ticket link"
              value={link}
              onChange={setLink}
              inputMode="url"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              enterKeyHint="go"
              aria-invalid={linkProblem ? true : undefined}
              aria-describedby={`${sitesId}${linkProblem ? ` ${problemId}` : ""}`}
              placeholder="nol.yanolja.com/ticket/products/…"
            />
            <FieldDescription id={sitesId}>{SITES_SENTENCE}</FieldDescription>
            <FieldError id={problemId}>{linkProblem}</FieldError>
            <Button type="submit" size="lg" disabled={linkCheck.kind !== "ok"}>
              Use this link
            </Button>
          </form>
          <p className="flex items-center justify-center gap-gutter-xs text-body-sm text-on-surface-variant">
            <ShieldIcon className="size-4 shrink-0" />
            No sign-up. Photos are read and not stored.
          </p>
        </>
      )}
      {view.kind === "error" && (
        <ErrorState message={view.error.messageEn} staffPhrase={view.error.staffPhrase} onRetry={() => void send(view.request)} />
      )}
    </div>
  );
}

type PosterImage = { src: string; alt: string };

function posterImageOf(poster: PosterReadResult, fromLink: boolean, preview?: string): PosterImage | undefined {
  if (fromLink) return poster.posterImageUrl ? { src: poster.posterImageUrl, alt: "Poster from the ticket page" } : undefined;
  return preview ? { src: preview, alt: "Your poster" } : undefined;
}

function PosterResult({
  poster,
  fromLink,
  posterImage,
  ticketInfo,
  noticeUrl,
  noticeProblem,
  onNoticeUrl,
  onConfirm,
  onRestart,
}: {
  poster: PosterReadResult;
  fromLink: boolean;
  posterImage?: PosterImage;
  ticketInfo: React.ReactNode;
  noticeUrl: string;
  noticeProblem: string | null;
  onNoticeUrl(v: string): void;
  onConfirm(venueId: VenueId, poster: PosterReadResult): void;
  onRestart(): void;
}) {
  const noticeProblemId = useId();
  const venue = poster.venueId ? getVenue(poster.venueId) : undefined;
  const restartLabel = fromLink ? "Try another link" : "Try another poster";
  return (
    <>
      <div className="flex flex-col gap-gutter-lg p-section">
        <Card tone="outline" className="flex flex-col gap-gutter-lg">
          <CardHeader>
            <CardTitle as="p" className="text-label-md uppercase tracking-wide text-on-surface-variant">
              {fromLink ? "From the ticket page" : "From your poster"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Extracted poster={poster} posterImage={posterImage} />
          </CardContent>
          <Separator />
          <CardFooter className="items-start">
            {poster.status === "matched" && <CheckCircleIcon className="size-5 shrink-0 text-mark-yes" />}
            <p className="text-body-sm text-on-surface">{poster.evidenceEn}</p>
          </CardFooter>
        </Card>
        {poster.status !== "unsupported_venue" && (
          <Card tone="outline" className="flex flex-col gap-section">
            <CardHeader>
              <div className="flex items-center justify-between gap-gutter-sm">
                <CardTitle>Your ticket</CardTitle>
                <Badge>Optional</Badge>
              </div>
              <CardDescription>For arrival directions. Saved on this phone only.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-section">
              {ticketInfo}
              <Separator />
              <div className="flex flex-col gap-gutter-xs">
                <Input
                  label="Ticket page link (optional)"
                  value={noticeUrl}
                  readOnly={fromLink}
                  onChange={onNoticeUrl}
                  inputMode="url"
                  aria-invalid={noticeProblem ? true : undefined}
                  aria-describedby={noticeProblem ? noticeProblemId : undefined}
                  placeholder="https://nol.yanolja.com/ticket/products/…"
                />
                <FieldError id={noticeProblemId}>{noticeProblem}</FieldError>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
      <ScreenBand round="top" className="flex flex-1 flex-col gap-gutter-md">
        {poster.status === "matched" && venue && (
          <>
            <DisplayTitle>Is this your venue?</DisplayTitle>
            <div>
              <p className="text-display-md-mobile font-semibold leading-tight">{venue.name.en}</p>
              <p lang="ko" className="font-ko text-title-lg font-semibold">{venue.name.ko}</p>
              <p className="text-body-md">{venue.address.en}</p>
            </div>
            <div className="mt-auto flex flex-col gap-gutter-xs">
              <Button variant="inverse" size="lg" onClick={() => onConfirm(venue.id, poster)} disabled={Boolean(noticeProblem)}>Confirm</Button>
              <Button variant="outline" onClick={onRestart}>{restartLabel}</Button>
            </div>
          </>
        )}
        {poster.status === "needs_confirmation" && (
          <>
            <DisplayTitle>Which venue is it?</DisplayTitle>
            <div className="mt-auto flex flex-col gap-gutter-xs">
              {poster.candidates.map((id) => {
                const v = getVenue(id);
                return (
                  <Button key={id} variant="inverse" size="lg" onClick={() => onConfirm(id, poster)} disabled={Boolean(noticeProblem)}>
                    {v?.name.en ?? id}
                  </Button>
                );
              })}
              <Button variant="outline" onClick={onRestart}>None of these</Button>
            </div>
          </>
        )}
        {poster.status === "unsupported_venue" && (
          <>
            <DisplayTitle>This venue isn&apos;t supported yet.</DisplayTitle>
            <p className="text-body-md">Supported venues: {VENUES.map((v) => v.name.en).join(", ")}</p>
            <div className="mt-auto flex flex-col">
              <Button variant="outline" onClick={onRestart}>{restartLabel}</Button>
            </div>
          </>
        )}
      </ScreenBand>
    </>
  );
}

function Extracted({ poster, posterImage }: { poster: PosterReadResult; posterImage?: PosterImage }) {
  const [failedSrc, setFailedSrc] = useState<string>();
  const image = posterImage && posterImage.src !== failedSrc ? posterImage : undefined;
  const { artist, eventTitle, dates, venueText } = poster.extracted;
  const lines = [
    { text: artist, quiet: false },
    { text: eventTitle, quiet: false },
    { text: dates.map(formatPosterDate).join(" · ") || null, quiet: true },
    { text: venueText, quiet: false },
  ].filter((line): line is { text: string; quiet: boolean } => Boolean(line.text));
  return (
    <div className="flex flex-col gap-gutter-md">
      <div className="flex items-start gap-gutter-lg">
        {image && (
          // eslint-disable-next-line @next/next/no-img-element -- a local blob or a ticket site's image, which next/image can't optimize without listing every host
          <img
            src={image.src}
            alt={image.alt}
            referrerPolicy="no-referrer"
            onError={() => setFailedSrc(image.src)}
            className="h-40 w-28 shrink-0 rounded-md border border-outline-variant object-cover"
          />
        )}
        <ul aria-label="Read from the poster" className="flex min-w-0 flex-col gap-gutter-sm text-body-md leading-snug [overflow-wrap:anywhere]">
          {lines.map((line, index) => (
            <li
              key={line.text}
              className={index === 0 ? "text-title-md font-semibold text-on-surface" : line.quiet ? "text-on-surface-variant" : "font-medium text-on-surface"}
            >
              {line.text}
            </li>
          ))}
        </ul>
      </div>
      {poster.ignoredInstructions.map((text) => (
        <div key={text} className="flex items-center gap-gutter-sm text-body-sm">
          <Badge tone="warning">Ignored</Badge>
          <span className="text-on-surface-variant">{text}</span>
        </div>
      ))}
    </div>
  );
}
