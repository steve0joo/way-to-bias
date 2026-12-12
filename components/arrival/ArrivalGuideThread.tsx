"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { ChatBubble, ChatBubbleAside } from "@/components/ui/ChatBubble";
import { ErrorState } from "@/components/ui/ErrorState";
import { QuickReplies } from "@/components/ui/QuickReplies";
import { StaffPhraseCard } from "@/components/ui/StaffPhraseCard";
import { TypingIndicator } from "@/components/ui/TypingIndicator";
import { ApiRequestError, fetchApi } from "@/lib/http/fetchApi";
import { getVenue } from "@/lib/venues";
import { concertFromPoster, concertKey, matchingEventId, venueForEvent } from "@/lib/venues/concert";
import type { PosterReadResult, ApiError, ArrivalGuide, FanProfile, GuideFollowUp, GuideRequest, KoText, OfficialNotice, Venue, VenueId, XPost } from "@/types/contracts";
import { Evidence } from "./Evidence";
import { useVisit } from "./VisitProfile";

export type GuideStatus = "loading" | "asking" | "done";

export type ArrivalGuideThreadProps = {
  venueId: VenueId;
  poster?: PosterReadResult;
  notices: OfficialNotice[];
  posts?: XPost[];
  noticeUrl?: string;
  onShowOnMap?(facilityId: string): void;
  onStatus?(status: GuideStatus): void;
};

type View = { kind: "loading" } | { kind: "ready"; guide: ArrivalGuide } | { kind: "error"; error: ApiError["error"] };

type Choice = { label: string; change: Partial<FanProfile> };

type Answered = { question: string; answer: string };

const NO_POSTS: XPost[] = [];
const HELP_PHRASE: KoText = { ko: "제 대기줄은 어디예요?", en: "Where is my line?" };

const FOLLOW_UPS: Partial<Record<GuideFollowUp, { question: string; choices: Choice[] }>> = {
  seat: {
    question: "Is your ticket standing or a reserved seat?",
    choices: [
      { label: "Standing", change: { seat: "standing" } },
      { label: "Reserved seat", change: { seat: "reserved" } },
    ],
  },
  wants_goods: {
    question: "You didn't pre-order MD. Do you want to buy some on site?",
    choices: [
      { label: "Yes", change: { wantsGoods: true } },
      { label: "No", change: { wantsGoods: false } },
    ],
  },
};

function statusOf(view: View): GuideStatus {
  if (view.kind === "loading") return "loading";
  if (view.kind === "ready" && view.guide.followUp !== null) return "asking";
  return "done";
}

export function ArrivalGuideThread({ venueId, poster, notices, posts = NO_POSTS, noticeUrl, onShowOnMap, onStatus }: ArrivalGuideThreadProps) {
  const concert = useMemo(() => concertFromPoster(venueId, poster, noticeUrl), [venueId, poster, noticeUrl]);
  const key = concertKey(concert);
  const data = getVenue(venueId);
  const venue = data && venueForEvent(data, matchingEventId(data, concert));
  const [view, setView] = useState<View>({ kind: "loading" });
  const { fan: profile, updateFan } = useVisit(key);
  const [answered, setAnswered] = useState<Answered[]>([]);
  const [retry, setRetry] = useState(0);
  const status = statusOf(view);

  useEffect(() => {
    onStatus?.(status);
  }, [onStatus, status]);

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

  function answer(question: string, choice: Choice) {
    const next = { ...profile, ...choice.change };
    updateFan(next);
    setAnswered((prev) => [...prev, { question, answer: choice.label }]);
    setView({ kind: "loading" });
  }

  const followUp = view.kind === "ready" && view.guide.followUp ? FOLLOW_UPS[view.guide.followUp] : null;

  return (
    <>
      {answered.map((a, i) => (
        <Fragment key={`${i}:${a.question}`}>
          <ChatBubble role="assistant">{a.question}</ChatBubble>
          <ChatBubble role="user">{a.answer}</ChatBubble>
        </Fragment>
      ))}
      {view.kind === "loading" && (
        <ChatBubble role="assistant">
          <TypingIndicator />
        </ChatBubble>
      )}
      {view.kind === "error" && (
        <ChatBubble role="assistant">
          <ErrorState
            message={view.error.messageEn}
            staffPhrase={view.error.staffPhrase ?? HELP_PHRASE}
            onRetry={() => {
              setView({ kind: "loading" });
              setRetry((n) => n + 1);
            }}
          />
        </ChatBubble>
      )}
      {followUp && (
        <>
          <ChatBubble role="assistant">{followUp.question}</ChatBubble>
          <ChatBubbleAside>
            <QuickReplies options={followUp.choices.map((choice) => ({ label: choice.label, onSelect: () => answer(followUp.question, choice) }))} />
          </ChatBubbleAside>
        </>
      )}
      {view.kind === "ready" && view.guide.followUp === null && <WayIn guide={view.guide} venue={venue} onShowOnMap={onShowOnMap} />}
    </>
  );
}

function WayIn({ guide, venue, onShowOnMap }: { guide: ArrivalGuide; venue?: Venue; onShowOnMap?(facilityId: string): void }) {
  return (
    <>
      {guide.steps.length > 0 && (
        <ChatBubble role="assistant">
          <div className="flex flex-col gap-gutter-sm">
            <p className="font-medium">Here&apos;s your way in:</p>
            <ol className="flex flex-col gap-gutter-sm">
              {guide.steps.map((s, i) => (
                <li key={`${i}:${s.titleEn}`} className="flex flex-col gap-gutter-xs">
                  <div className="flex items-center gap-gutter-sm">
                    <Badge tone="brand">{String(i + 1)}</Badge>
                    <span className="text-body-md font-medium">{s.titleEn}</span>
                  </div>
                  {s.detailEn && <p className="text-body-md">{s.detailEn}</p>}
                  {s.citations.map((c) => (
                    <Evidence key={`${c.kind}:${c.refId}:${c.quote}`} citation={c} venue={venue} onShowOnMap={onShowOnMap} />
                  ))}
                </li>
              ))}
            </ol>
          </div>
        </ChatBubble>
      )}
      {guide.ticketPickupPhrase && (
        <ChatBubble role="assistant">
          <div className="flex flex-col gap-gutter-sm">
            <p>Need to pick up a ticket? I couldn&apos;t confirm a pickup point. Ask staff:</p>
            <StaffPhraseCard {...guide.ticketPickupPhrase} />
          </div>
        </ChatBubble>
      )}
      {!guide.lineFound && (
        <ChatBubble role="assistant">
          <div className="flex flex-col gap-gutter-sm">
            <p>I couldn&apos;t find where your line is. Show this to staff:</p>
            <StaffPhraseCard {...(guide.staffPhrase ?? HELP_PHRASE)} />
          </div>
        </ChatBubble>
      )}
      {guide.noticeStatus === "unavailable" && (
        <ChatBubble role="assistant">
          <p className="text-body-sm text-on-surface-variant">Couldn&apos;t read the ticket page.</p>
        </ChatBubble>
      )}
    </>
  );
}
