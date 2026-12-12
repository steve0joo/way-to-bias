"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DisplayTitle } from "@/components/ui/DisplayTitle";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/Input";
import { ScreenBand } from "@/components/ui/ScreenBand";
import { Skeleton } from "@/components/ui/Skeleton";
import { UploadDropzone } from "@/components/ui/UploadDropzone";
import { EMPTY_PROFILE, saveProfile } from "@/components/arrival/fanProfile";
import { requestNotices } from "@/components/arrival/officialNotices";
import { ApiRequestError, fetchApi } from "@/lib/http/fetchApi";
import { UNSUPPORTED_IMAGE_MESSAGE } from "@/lib/image/resize";
import { isAllowedNoticeUrl, UNSUPPORTED_TICKET_SITE } from "@/lib/notice/client";
import { getVenue, VENUES } from "@/lib/venues";
import { concertFromPoster, concertKey } from "@/lib/venues/concert";
import type { ApiError, FanProfile, ImageInput, PosterReadRequest, PosterReadResult, SeatType, VenueId } from "@/types/contracts";
import { preparePoster } from "./posterImage";

export type PosterScreenProps = {
  onConfirmed(venueId: VenueId, poster: PosterReadResult, noticeUrl?: string): void;
};

type View =
  | { kind: "idle"; message?: string }
  | { kind: "reading" }
  | { kind: "read"; poster: PosterReadResult; fromLink: boolean }
  | { kind: "error"; error: ApiError["error"]; request: PosterReadRequest };


export function PosterScreen({ onConfirmed }: PosterScreenProps) {
  const [view, setView] = useState<View>({ kind: "idle" });
  const [noticeUrl, setNoticeUrl] = useState("");
  const [link, setLink] = useState("");
  const [profile, setProfile] = useState<FanProfile>(EMPTY_PROFILE);

  const trimmedUrl = noticeUrl.trim();
  const noticeProblem = trimmedUrl && !isAllowedNoticeUrl(trimmedUrl) ? UNSUPPORTED_TICKET_SITE : null;

  const trimmedLink = link.trim();
  const linkProblem = trimmedLink && !isAllowedNoticeUrl(trimmedLink) ? UNSUPPORTED_TICKET_SITE : null;

  async function send(request: PosterReadRequest) {
    setProfile(EMPTY_PROFILE);
    setNoticeUrl("noticeUrl" in request ? request.noticeUrl : "");
    setView({ kind: "reading" });
    const fromLink = "noticeUrl" in request;
    try {
      setView({ kind: "read", poster: await fetchApi<PosterReadResult>("/api/poster", { method: "POST", body: request }), fromLink });
    } catch (e) {
      const error: ApiError["error"] =
        e instanceof ApiRequestError ? e.error : { code: "INTERNAL", messageEn: "Something went wrong. Please try again.", retryable: true };
      setView({ kind: "error", error, request });
    }
  }

  function submitLink() {
    if (!trimmedLink || linkProblem) return;
    void send({ noticeUrl: trimmedLink });
  }

  async function onFile(file: File) {
    let image: ImageInput;
    try {
      image = await preparePoster(file);
    } catch {
      setView({ kind: "idle", message: UNSUPPORTED_IMAGE_MESSAGE });
      return;
    }
    await send(image);
  }

  function confirm(venueId: VenueId, poster: PosterReadResult) {
    if (noticeProblem) return;
    const concert = concertFromPoster(venueId, poster, trimmedUrl);
    saveProfile(concertKey(concert), profile);
    void requestNotices(concert).catch(() => undefined);
    onConfirmed(venueId, poster, trimmedUrl || undefined);
  }

  const upload = (message?: string) => (
    <>
      {message && <p role="status" className="text-body-md text-on-surface">{message}</p>}
      <UploadDropzone label="Upload a poster photo" onFile={onFile} />
      <form
        className="flex flex-col gap-gutter-xs"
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
          placeholder="https://nol.yanolja.com/ticket/products/…"
        />
        {linkProblem && <p className="text-body-sm text-error">{linkProblem}</p>}
        <Button type="submit" variant="secondary" disabled={!trimmedLink || Boolean(linkProblem)}>
          Use this link
        </Button>
      </form>
    </>
  );

  if (view.kind !== "read" || view.poster.status === "unreadable") {
    return (
      <div className="flex flex-1 flex-col gap-gutter-lg p-section">
        <DisplayTitle>Find your venue</DisplayTitle>
        {view.kind === "idle" && upload(view.message)}
        {view.kind === "reading" && <Skeleton lines={4} />}
        {view.kind === "error" && (
          <ErrorState message={view.error.messageEn} staffPhrase={view.error.staffPhrase} onRetry={() => void send(view.request)} />
        )}
        {view.kind === "read" &&
          upload(view.fromLink ? "Couldn't find the venue on this page." : "Couldn't read the poster. Try a clearer photo.")}
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <PosterResult
          poster={view.poster}
          fromLink={view.fromLink}
          ticketInfo={<TicketInfo profile={profile} onChange={setProfile} />}
          noticeUrl={noticeUrl}
          noticeProblem={noticeProblem}
          onNoticeUrl={setNoticeUrl}
          onConfirm={confirm}
          onRestart={() => {
            setLink("");
            setView({ kind: "idle" });
          }}
      />
    </div>
  );
}

function PosterResult({
  poster,
  fromLink,
  ticketInfo,
  noticeUrl,
  noticeProblem,
  onNoticeUrl,
  onConfirm,
  onRestart,
}: {
  poster: PosterReadResult;
  fromLink: boolean;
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
        readOnly={fromLink}
        onChange={onNoticeUrl}
        inputMode="url"
        placeholder="https://nol.yanolja.com/ticket/products/…"
      />
      {noticeProblem && <p className="text-body-sm text-error">{noticeProblem}</p>}
    </div>
  );

  const restartLabel = fromLink ? "Try another link" : "Try another poster";
  return (
    <>
      <div className="flex flex-col gap-gutter-md p-section">
        <Extracted poster={poster} />
        <p className="text-body-md text-on-surface-variant">{poster.evidenceEn}</p>
        {poster.status !== "unsupported_venue" && (
          <>
            {ticketInfo}
            {noticeField}
          </>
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
              <Button variant="ghost" onClick={onRestart}>{restartLabel}</Button>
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
              <Button variant="ghost" onClick={onRestart}>None of these</Button>
            </div>
          </>
        )}
        {poster.status === "unsupported_venue" && (
          <>
            <DisplayTitle>This venue isn&apos;t supported yet.</DisplayTitle>
            <p className="text-body-md">Supported venues: {VENUES.map((v) => v.name.en).join(", ")}</p>
            <div className="mt-auto flex flex-col">
              <Button variant="ghost" onClick={onRestart}>{restartLabel}</Button>
            </div>
          </>
        )}
      </ScreenBand>
    </>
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
            <dd className="text-body-md font-medium text-on-surface">{v}</dd>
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
      <p className="text-body-sm text-on-surface-variant">Choose your seat type for arrival directions. This is optional and saved on this phone.</p>
      <div className="flex flex-wrap gap-gutter-xs">
        {SEATS.map(([seat, label]) => (
          <Button
            key={seat}
            variant={profile.seat === seat ? "inverse" : "secondary"}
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
            variant={profile.goodsPreordered === preordered ? "inverse" : "secondary"}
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
