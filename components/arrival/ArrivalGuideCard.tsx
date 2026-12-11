"use client";

import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { StaffPhraseCard } from "@/components/ui/StaffPhraseCard";
import { ApiRequestError, fetchApi } from "@/lib/http/fetchApi";
import { getVenue } from "@/lib/venues";
import { concertFromPoster, concertKey, matchingEventId, venueForEvent } from "@/lib/venues/concert";
import type { PosterReadResult, ApiError, ArrivalGuide, FanProfile, GuideRequest, KoText, OfficialNotice, SeatType, VenueId, XPost } from "@/types/contracts";
import { Evidence } from "./Evidence";
import { savedProfile, saveProfile } from "./fanProfile";

export type ArrivalGuideCardProps = {
  venueId: VenueId;
  poster?: PosterReadResult;
  notices: OfficialNotice[];
  posts?: XPost[];
  noticeUrl?: string;
  onShowOnMap?(facilityId: string): void;
};

type View = { kind: "loading" } | { kind: "ready"; guide: ArrivalGuide } | { kind: "error"; error: ApiError["error"] };

const NO_POSTS: XPost[] = [];
const HELP_PHRASE: KoText = { ko: "제 대기줄은 어디예요?", en: "Where is my line?" };
const SEAT_CHOICES: [SeatType, string][] = [
  ["standing", "Standing"],
  ["reserved", "Reserved seat"],
];

export function ArrivalGuideCard({ venueId, poster, notices, posts = NO_POSTS, noticeUrl, onShowOnMap }: ArrivalGuideCardProps) {
  const concert = useMemo(() => concertFromPoster(venueId, poster, noticeUrl), [venueId, poster, noticeUrl]);
  const key = concertKey(concert);
  const data = getVenue(venueId);
  const venue = data && venueForEvent(data, matchingEventId(data, concert));
  const [view, setView] = useState<View>({ kind: "loading" });
  const [profile, setProfile] = useState(() => savedProfile(key));
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    const body: GuideRequest = {
      ...concert,
      profile,
      ...(posts.length > 0 && { officialPosts: posts.slice(0, 20) }),
      ...(notices.length > 0 && { officialNotices: notices }),
    };
    void fetchApi<ArrivalGuide>("/api/arrival-guide", { method: "POST", body }).then(
      (guide) => {
        if (active) setView({ kind: "ready", guide });
      },
      (e: unknown) => {
        if (active) setView({
          kind: "error",
          error: e instanceof ApiRequestError ? e.error : { code: "INTERNAL", messageEn: "Something went wrong. Please try again.", retryable: true },
        });
      },
    );
    return () => { active = false; };
  }, [concert, profile, notices, posts, retry]);

  function answer(change: Partial<FanProfile>) {
    const next = { ...profile, ...change };
    saveProfile(key, next);
    setView({ kind: "loading" });
    setProfile(next);
  }

  return (
    <Card className="flex flex-col gap-gutter-md">
      <h2 className="text-title-md">Your way in</h2>
      {profile.seat !== "unknown" && (
        <p className="text-body-sm text-on-surface-variant">{profile.seat === "standing" ? "Standing" : "Reserved seat"}</p>
      )}
      {view.kind === "loading" && <Skeleton lines={3} />}
      {view.kind === "error" && (
        <ErrorState
          message={view.error.messageEn}
          staffPhrase={view.error.staffPhrase ?? HELP_PHRASE}
          onRetry={() => {
            setView({ kind: "loading" });
            setRetry((n) => n + 1);
          }}
        />
      )}
      {view.kind === "ready" && view.guide.followUp === "seat" && (
        <div className="flex flex-col gap-gutter-sm">
          <p className="text-body-md font-semibold">Is your ticket standing or a reserved seat?</p>
          <div className="flex gap-gutter-sm">
            {SEAT_CHOICES.map(([seat, label]) => (
              <Button key={seat} variant="secondary" onClick={() => answer({ seat })}>
                {label}
              </Button>
            ))}
          </div>
        </div>
      )}
      {view.kind === "ready" && view.guide.followUp === "wants_goods" && (
        <div className="flex flex-col gap-gutter-sm">
          <p className="text-body-md font-semibold">You didn&apos;t pre-order MD. Do you want to buy some on site?</p>
          <div className="flex gap-gutter-sm">
            <Button variant="secondary" onClick={() => answer({ wantsGoods: true })}>
              Yes
            </Button>
            <Button variant="secondary" onClick={() => answer({ wantsGoods: false })}>
              No
            </Button>
          </div>
        </div>
      )}
      {view.kind === "ready" && view.guide.followUp === null && (
        <>
          <ol className="flex flex-col gap-gutter-md">
            {view.guide.steps.map((s, i) => (
              <li key={`${i}:${s.titleEn}`} className="flex flex-col gap-gutter-xs">
                <div className="flex items-center gap-gutter-sm">
                  <Badge tone="brand">{String(i + 1)}</Badge>
                  <span className="text-body-md font-semibold">{s.titleEn}</span>
                </div>
                {s.detailEn && <p className="text-body-md text-on-surface">{s.detailEn}</p>}
                {s.citations.map((c) => (
                  <Evidence key={`${c.kind}:${c.refId}:${c.quote}`} citation={c} venue={venue} onShowOnMap={onShowOnMap} />
                ))}
              </li>
            ))}
          </ol>
          {view.guide.ticketPickupPhrase && (
            <>
              <p className="text-body-md text-on-surface">Need to pick up a ticket? I couldn&apos;t confirm a pickup point. Ask staff:</p>
              <StaffPhraseCard {...view.guide.ticketPickupPhrase} />
            </>
          )}
          {!view.guide.lineFound && (
            <>
              <p className="text-body-md text-on-surface">I couldn&apos;t find where your line is. Show this to staff:</p>
              <StaffPhraseCard {...(view.guide.staffPhrase ?? HELP_PHRASE)} />
            </>
          )}
          {view.guide.noticeStatus === "unavailable" && <p className="text-body-sm text-on-surface-variant">Couldn&apos;t read the ticket page.</p>}
        </>
      )}
    </Card>
  );
}
