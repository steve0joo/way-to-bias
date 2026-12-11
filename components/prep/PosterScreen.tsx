"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { PhotoButton } from "@/components/ui/PhotoButton";
import { ShieldIcon } from "@/components/ui/icons";
import { saveProfile } from "@/components/arrival/fanProfile";
import { requestNotices } from "@/components/arrival/officialNotices";
import { ApiRequestError, fetchApi } from "@/lib/http/fetchApi";
import { UNSUPPORTED_IMAGE_MESSAGE } from "@/lib/image/resize";
import { isAllowedNoticeUrl } from "@/lib/notice/client";
import { getVenue, VENUES } from "@/lib/venues";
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

const UNSUPPORTED_NOTICE = "This ticket site isn't supported yet.";

export function PosterScreen({ onConfirmed }: PosterScreenProps) {
  const [view, setView] = useState<View>({ kind: "idle" });
  const [noticeUrl, setNoticeUrl] = useState("");
  const [link, setLink] = useState("");
  const [profile, setProfile] = useState<FanProfile>({ seat: "unknown", goodsPreordered: null });

  const trimmedUrl = noticeUrl.trim();
  const noticeProblem = trimmedUrl && !isAllowedNoticeUrl(trimmedUrl) ? UNSUPPORTED_NOTICE : null;

  const trimmedLink = link.trim();
  const linkProblem = trimmedLink && !isAllowedNoticeUrl(trimmedLink) ? UNSUPPORTED_NOTICE : null;

  async function send(request: PosterReadRequest) {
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
    setNoticeUrl(trimmedLink);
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
    saveProfile(venueId, profile);
    const { artist, eventTitle, dates } = poster.extracted;
    void requestNotices({
      venueId,
      ...(artist && { artist }),
      ...(eventTitle && { eventTitle }),
      dates,
      ...(trimmedUrl && { noticeUrl: trimmedUrl }),
    }).catch(() => undefined);
    onConfirmed(venueId, poster, trimmedUrl || undefined);
  }

  const upload = (message?: string) => (
    <>
      {message && <p role="status" className="text-body-md text-on-surface">{message}</p>}
      <div className="flex flex-col gap-gutter-sm">
        <PhotoButton source="camera" label="Scan your poster" onFile={onFile} />
        <PhotoButton source="library" label="Choose a photo" onFile={onFile} />
      </div>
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
        <Button type="submit" variant="ghost" disabled={!trimmedLink || Boolean(linkProblem)}>
          Use this link
        </Button>
      </form>
      <p className="flex items-center justify-center gap-gutter-xs text-body-sm text-on-surface-variant">
        <ShieldIcon className="size-4 shrink-0" />
        No sign-up. Photos are read and not stored.
      </p>
    </>
  );

  if (view.kind === "idle") {
    return (
      <section className="flex flex-col gap-section py-section">
        <div className="flex flex-col gap-gutter-md">
          <h1 className="font-display text-display-md-mobile font-bold">Your concert, from poster to gate.</h1>
          <p className="text-title-md font-normal text-on-surface-variant">
            Snap your Korean concert poster once. We find your venue and guide you there, step by step.
          </p>
          <ul aria-label="Supported venues" className="flex flex-wrap gap-gutter-sm">
            {VENUES.map((v) => (
              <li key={v.id} className="rounded-full bg-surface-high px-gutter-md py-gutter-xs text-body-sm text-on-surface">
                {v.name.en}
              </li>
            ))}
          </ul>
        </div>
        {upload(view.message)}
      </section>
    );
  }

  return (
    <Card className="flex flex-col gap-gutter-md">
      <h1 className="text-title-lg">Find your venue</h1>
      {view.kind === "reading" && <Skeleton lines={4} />}
      {view.kind === "error" && (
        <ErrorState message={view.error.messageEn} staffPhrase={view.error.staffPhrase} onRetry={() => void send(view.request)} />
      )}
      {view.kind === "read" && (
        <PosterResult
          poster={view.poster}
          fromLink={view.fromLink}
          ticketInfo={<TicketInfo profile={profile} onChange={setProfile} />}
          noticeUrl={noticeUrl}
          noticeProblem={noticeProblem}
          onNoticeUrl={setNoticeUrl}
          onConfirm={confirm}
          onRestart={() => setView({ kind: "idle" })}
          upload={upload}
        />
      )}
    </Card>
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
  upload,
}: {
  poster: PosterReadResult;
  fromLink: boolean;
  ticketInfo: React.ReactNode;
  noticeUrl: string;
  noticeProblem: string | null;
  onNoticeUrl(v: string): void;
  onConfirm(venueId: VenueId, poster: PosterReadResult): void;
  onRestart(): void;
  upload(message?: string): React.ReactNode;
}) {
  if (poster.status === "unreadable") {
    return upload(fromLink ? "Couldn't find the venue on this page." : "Couldn't read the poster. Try a clearer photo.");
  }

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
