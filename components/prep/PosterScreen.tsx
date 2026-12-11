"use client";

import { useEffect, useId, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/Input";
import { ShieldIcon } from "@/components/ui/icons";
import { EMPTY_PROFILE, saveProfile } from "@/components/arrival/fanProfile";
import { requestNotices } from "@/components/arrival/officialNotices";
import { ApiRequestError, fetchApi } from "@/lib/http/fetchApi";
import { UNSUPPORTED_IMAGE_MESSAGE } from "@/lib/image/resize";
import { getVenue, VENUES } from "@/lib/venues";
import { concertFromPoster, concertKey } from "@/lib/venues/concert";
import type {
  ApiError,
  FanProfile,
  ImageInput,
  PosterReadRequest,
  PosterReadResult,
  VenueId,
} from "@/types/contracts";
import { preparePoster } from "./posterImage";
import { PosterStack } from "./PosterStack";
import { TicketInfo } from "./TicketInfo";
import { VenueChoice } from "./VenueChoice";
import { checkTicketLink, SUPPORTED_TICKET_SITES } from "./ticketLink";

export type PosterScreenProps = {
  onConfirmed(
    venueId: VenueId,
    poster: PosterReadResult,
    noticeUrl?: string,
  ): void;
};

type View =
  | { kind: "idle"; message?: string }
  | { kind: "reading"; from: "photo" | "link" }
  | { kind: "read"; poster: PosterReadResult; fromLink: boolean }
  | { kind: "error"; error: ApiError["error"]; request: PosterReadRequest };

const UNREADABLE_MESSAGE = {
  link: "Couldn't find the venue on this page.",
  photo: "Couldn't read the poster. Try a clearer photo.",
};
const READING_STATUS = {
  photo: "Reading your poster…",
  link: "Opening the ticket page…",
};
const START_ACTION_CLASS = "py-gutter-md text-title-md";
const SITES_SENTENCE = `Works with ${SUPPORTED_TICKET_SITES.slice(0, -1).join(", ")} and ${SUPPORTED_TICKET_SITES.at(-1)} pages.`;

const showDate = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

function formatPosterDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? isoDate : showDate.format(date);
}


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
  const noticeProblem =
    noticeCheck.kind === "problem" ? noticeCheck.message : null;
  const confirmedNoticeUrl =
    noticeCheck.kind === "ok" ? noticeCheck.url : undefined;

  const sitesId = useId();
  const problemId = useId();
  const linkCheck = checkTicketLink(link);
  const linkProblem = linkCheck.kind === "problem" ? linkCheck.message : null;

  async function send(request: PosterReadRequest) {
    const from = "noticeUrl" in request ? "link" : "photo";
    setProfile(EMPTY_PROFILE);
    setNoticeUrl("noticeUrl" in request ? request.noticeUrl : "");
    setView({ kind: "reading", from });
    try {
      const poster = await fetchApi<PosterReadResult>("/api/poster", {
        method: "POST",
        body: request,
      });
      if (poster.status === "unreadable") {
        setPreview(undefined);
        setView({ kind: "idle", message: UNREADABLE_MESSAGE[from] });
      } else {
        setView({ kind: "read", poster, fromLink: from === "link" });
      }
    } catch (e) {
      const error: ApiError["error"] =
        e instanceof ApiRequestError
          ? e.error
          : {
              code: "INTERNAL",
              messageEn: "Something went wrong. Please try again.",
              retryable: true,
            };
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

  return (
    <section className="flex flex-col gap-section pb-section">
      {view.kind !== "read" && (
        <PosterStack
          previewSrc={view.kind === "idle" ? undefined : preview}
          status={
            view.kind === "reading" ? READING_STATUS[view.from] : undefined
          }
          onFile={(file) => void onFile(file)}
          onLink={onDroppedLink}
        />
      )}

      {view.kind === "idle" && (
        <>
          <div className="flex flex-col gap-gutter-sm">
            <h1 className="font-billboard text-billboard uppercase">
              Find your venue
            </h1>
            <p className="text-title-md font-normal text-on-surface-variant">
              Add your concert poster or paste a ticket link. We’ll find the
              venue and show you the way.
            </p>
          </div>
          {view.message && (
            <p
              role="status"
              className="rounded-lg bg-surface-low px-gutter-lg py-gutter-md text-body-md font-semibold"
            >
              {view.message}
            </p>
          )}
          <div
            aria-hidden
            className="flex items-center gap-gutter-md text-label-md font-semibold text-on-surface-variant"
          >
            <span className="h-px flex-1 bg-outline-variant" />
            or
            <span className="h-px flex-1 bg-outline-variant" />
          </div>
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
            <p id={sitesId} className="text-body-sm text-on-surface-variant">
              {SITES_SENTENCE}
            </p>
            {linkProblem && (
              <p
                id={problemId}
                className="text-body-sm font-semibold text-error"
              >
                {linkProblem}
              </p>
            )}
            <Button
              type="submit"
              className={START_ACTION_CLASS}
              disabled={linkCheck.kind !== "ok"}
            >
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
        <ErrorState
          message={view.error.messageEn}
          staffPhrase={view.error.staffPhrase}
          onRetry={() => void send(view.request)}
        />
      )}
      {view.kind === "read" && (
        <PosterResult
          poster={view.poster}
          fromLink={view.fromLink}
          previewSrc={preview}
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

function venueChoiceOf(poster: PosterReadResult, fromLink: boolean) {
  const tryAnother = fromLink ? "Try another link" : "Try another poster";
  if (poster.status === "matched") {
    const venue = poster.venueId ? getVenue(poster.venueId) : undefined;
    return venue
      ? {
          legend: "Is this your venue?",
          venues: [venue],
          restartLabel: tryAnother,
        }
      : null;
  }
  if (poster.status === "needs_confirmation") {
    const venues = poster.candidates.flatMap((id) => getVenue(id) ?? []);
    return venues.length > 0
      ? { legend: "Which venue is it?", venues, restartLabel: "None of these" }
      : null;
  }
  return null;
}

function PosterResult({
  poster,
  fromLink,
  previewSrc,
  ticketInfo,
  noticeUrl,
  noticeProblem,
  onNoticeUrl,
  onConfirm,
  onRestart,
}: {
  poster: PosterReadResult;
  fromLink: boolean;
  previewSrc?: string;
  ticketInfo: React.ReactNode;
  noticeUrl: string;
  noticeProblem: string | null;
  onNoticeUrl(v: string): void;
  onConfirm(venueId: VenueId, poster: PosterReadResult): void;
  onRestart(): void;
}) {
  const choice = venueChoiceOf(poster, fromLink);
  const [selectedId, setSelectedId] = useState<VenueId | null>(
    choice?.venues.length === 1 ? choice.venues[0].id : null,
  );
  const noticeField = (
    <div className="flex flex-col gap-gutter-xs">
      <Input
        label="Ticket page link (optional)"
        value={noticeUrl}
        readOnly={fromLink}
        onChange={onNoticeUrl}
        inputMode="url"
        placeholder="https://nol.yanolja.com/ticket/products/…"
      />
      {noticeProblem && (
        <p className="text-body-sm text-error">{noticeProblem}</p>
      )}
    </div>
  );

  return (
    <div className="flex flex-col gap-gutter-md">
      <Extracted poster={poster} previewSrc={previewSrc} />
      <p className="text-body-md text-on-surface-variant">
        {poster.evidenceEn}
      </p>

      {choice && (
        <>
          <div className="rounded-xl bg-primary-container p-section text-on-primary-container">
            <VenueChoice
              legend={choice.legend}
              venues={choice.venues}
              selectedId={selectedId}
              onSelect={setSelectedId}
            />
          </div>
          {ticketInfo}
          {noticeField}
          <Button
            className={START_ACTION_CLASS}
            onClick={() => selectedId && onConfirm(selectedId, poster)}
            disabled={!selectedId || Boolean(noticeProblem)}
          >
            Confirm
          </Button>
          <Button variant="ghost" onClick={onRestart}>
            {choice.restartLabel}
          </Button>
        </>
      )}

      {poster.status === "unsupported_venue" && (
        <>
          <p className="font-billboard text-billboard uppercase">
            This venue isn&apos;t supported yet.
          </p>
          <p className="text-body-sm text-on-surface-variant">
            Supported venues: {VENUES.map((v) => v.name.en).join(", ")}
          </p>
          <Button variant="ghost" onClick={onRestart}>
            {fromLink ? "Try another link" : "Try another poster"}
          </Button>
        </>
      )}
    </div>
  );
}

function Extracted({
  poster,
  previewSrc,
}: {
  poster: PosterReadResult;
  previewSrc?: string;
}) {
  const { artist, eventTitle, dates, venueText } = poster.extracted;
  const lines = [
    { text: artist, quiet: false },
    { text: eventTitle, quiet: false },
    { text: dates.map(formatPosterDate).join(" · ") || null, quiet: true },
    { text: venueText, quiet: false },
  ].filter((line): line is { text: string; quiet: boolean } =>
    Boolean(line.text),
  );
  return (
    <div className="flex flex-col gap-gutter-md">
      <div className="flex items-center gap-gutter-lg">
        {previewSrc && (
          // eslint-disable-next-line @next/next/no-img-element -- the preview is a local blob URL, which next/image can't optimize
          <img
            src={previewSrc}
            alt="Your poster"
            className="h-52 w-36 shrink-0 rounded-lg border border-outline-variant object-cover"
          />
        )}
        <ul
          aria-label="Read from the poster"
          className="flex min-w-0 flex-col gap-gutter-md text-body-md leading-tight"
        >
          {lines.map((line) => (
            <li
              key={line.text}
              className={
                line.quiet
                  ? "text-on-surface-variant"
                  : "font-semibold text-on-surface"
              }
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
