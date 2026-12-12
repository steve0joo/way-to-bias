"use client";

import { useEffect, useState } from "react";
import { AlertDetail, CATEGORY_LABEL, hhmm } from "@/components/alerts/AlertBanner";
import { savedAlerts } from "@/components/alerts/useAlertPolling";
import { AccountScreen } from "@/components/prep/AccountScreen";
import { Badge } from "@/components/ui/Badge";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { BellIcon, MapIcon, MegaphoneIcon } from "@/components/ui/icons";
import { Card } from "@/components/ui/Card";
import { ChatBubble } from "@/components/ui/ChatBubble";
import { ChatComposer } from "@/components/ui/ChatComposer";
import { ErrorState } from "@/components/ui/ErrorState";
import { Marker, MarkerContent } from "@/components/ui/Marker";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/MessageScroller";
import { Skeleton } from "@/components/ui/Skeleton";
import { StaffPhraseCard } from "@/components/ui/StaffPhraseCard";
import { TypingIndicator } from "@/components/ui/TypingIndicator";
import { ApiRequestError, fetchApi } from "@/lib/http/fetchApi";
import { ArrivalGuideThread, type GuideStatus } from "./ArrivalGuideThread";
import { Evidence } from "./Evidence";
import { FollowUp } from "./FollowUp";
import { NearbyAnswer, RouteToPlace } from "./AgentAction";
import { VenueMapCard, type MapFocus } from "./VenueMapCard";
import { NOTICE_CATEGORY_LABEL, pendingNotices, requestNotices, savedNotices } from "./officialNotices";
import { loadState } from "@/lib/state/storage";
import { getVenue } from "@/lib/venues";
import { concertFromPoster, concertKey, matchingEventId, venueForEvent } from "@/lib/venues/concert";
import type { ConcertContext, PosterReadResult, ApiError, KoText, OfficialNotice, Origin, Route, Subscription, Venue, VenueId, AgentMessage, AgentReply, AgentRequest } from "@/types/contracts";
import { saveProfile } from "./fanProfile";
import { VisitProfile, useVisit } from "./VisitProfile";

export type ArrivalScreenProps = {
  venueId: VenueId;
  poster?: PosterReadResult;
  subscription?: Subscription;
  noticeUrl?: string;
  onSubscribed(sub: Subscription): void;
  onRoute?(origin: Origin, route: Route): void;
};

const ASK_TOPICS = ["Ticket pickup", "Restrooms and lockers", "Fan club booth", "MD: where to buy and what's sold"];

const HELP_PHRASE: KoText = { ko: "도움이 필요해요. 안내 데스크가 어디예요?", en: "I need help. Where is the information desk?" };

type Reply =
  | { kind: "asking" }
  | { kind: "answered"; answer: AgentReply }
  | { kind: "error"; error: ApiError["error"] };

type Turn = { id: number; question: string; reply: Reply };

type Sheet = "map" | "notices" | "alerts" | "account";

function savedPoster(venueId: VenueId): PosterReadResult | undefined {
  const state = loadState(localStorage);
  return state.venueId === venueId ? state.poster : undefined;
}

export function ArrivalScreen(props: ArrivalScreenProps) {
  const [fallback] = useState(() => (props.poster ? undefined : savedPoster(props.venueId)));
  const poster = props.poster ?? fallback;
  const concert = concertFromPoster(props.venueId, poster, props.noticeUrl);
  const key = concertKey(concert);
  return <VisitProfile key={key} visitKey={key} dates={concert.dates}><ConcertArrival {...props} poster={poster} concert={concert} /></VisitProfile>;
}

function ConcertArrival({ venueId, poster, subscription, concert, onSubscribed, onRoute }: ArrivalScreenProps & { concert: ConcertContext }) {
  const key = concertKey(concert);
  const data = getVenue(venueId);
  const eventId = data && matchingEventId(data, concert);
  const venue = data && venueForEvent(data, eventId);
  const { fan, updateFan } = useVisit(key);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [nextTurnId, setNextTurnId] = useState(0);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const closeSheet = () => setSheet(null);
  const [guideStatus, setGuideStatus] = useState<GuideStatus>("loading");
  const [alerts] = useState(() => (subscription ? savedAlerts(subscription) : []));
  const [alertPosts] = useState(() => alerts.map((a) => a.post));
  const [notices, setNotices] = useState<OfficialNotice[]>(() => savedNotices(key));
  const [initialSearch] = useState(() => pendingNotices(key));
  const [noticesLoading, setNoticesLoading] = useState(Boolean(initialSearch));
  const [noticesError, setNoticesError] = useState(false);
  useEffect(() => {
    if (!initialSearch) return;
    let active = true;
    initialSearch.then((found) => {
      if (active) {
        setNotices(found);
        setNoticesError(false);
      }
    }, () => {
      if (active) setNoticesError(true);
    }).finally(() => {
      if (active) setNoticesLoading(false);
    });
    return () => { active = false; };
  }, [initialSearch]);
  const [mapFocus, setMapFocus] = useState<MapFocus | undefined>(undefined);
  const showOnMap = (facilityId: string) => {
    setMapFocus({ facilityId, at: Date.now() });
    setSheet("map");
  };

  function refreshNotices() {
    setNoticesLoading(true);
    setNoticesError(false);
    requestNotices(concert)
      .then((found) => {
        setNotices(found);
        setNoticesError(false);
      }, () => setNoticesError(true))
      .finally(() => setNoticesLoading(false));
  }

  function ask(question: string) {
    const q = question.trim();
    if (!q) return;
    const id = nextTurnId;
    setNextTurnId(id + 1);
    setTurns((prev) => [...prev, { id, question: q, reply: { kind: "asking" } }]);
    void answerTurn(id, q);
  }

  async function answerTurn(id: number, q: string) {
    const setReply = (reply: Reply) => setTurns((prev) => prev.map((t) => (t.id === id ? { ...t, reply } : t)));
    setReply({ kind: "asking" });
    const history: AgentMessage[] = turns.flatMap(t => [
      { role: "fan" as const, text: t.question },
      ...(t.reply.kind === "answered" ? [{ role: "agent" as const, text: t.reply.answer.text }] : []),
    ]);
    const body: AgentRequest = {
      ...concert,
      messages: [...history, { role: "fan", text: q }],
      fan,
      phase: "arrived",
      officialPosts: alerts.map((a) => a.post).slice(0, 20),
      ...(notices.length > 0 && { officialNotices: notices }),
    };
    try {
      const answer = await fetchApi<AgentReply>("/api/agent", { method: "POST", body });
      updateFan(answer.fan);
      saveProfile(key, answer.fan);
      if (answer.foundNotices.length) setNotices(prev => [...answer.foundNotices, ...prev.filter(n => !answer.foundNotices.some(f => f.id === n.id))].slice(0,10));
      setReply({ kind: "answered", answer });
    } catch (e) {
      const error = e instanceof ApiRequestError ? e.error : { code: "INTERNAL" as const, messageEn: "Something went wrong. Please try again.", retryable: true };
      setReply({ kind: "error", error });
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <MessageScrollerProvider autoScroll defaultScrollPosition="end">
        <MessageScroller className="flex-1">
          <MessageScrollerViewport>
            <MessageScrollerContent aria-label="Arrival chat" className="gap-gutter-md px-page-margin pt-gutter-lg pb-gutter-lg">
              <MessageScrollerItem>
                <Marker variant="separator">
                  <MarkerContent>Arrived</MarkerContent>
                </Marker>
              </MessageScrollerItem>
              <MessageScrollerItem>
                <ChatBubble role="assistant">
                  <p className="font-medium">You&apos;re at {venue ? venue.name.en : "the venue"}</p>
                  {(concert.artist || concert.eventTitle) && (
                    <p className="text-body-sm text-on-surface-variant">
                      {[concert.eventTitle || concert.artist, concert.eventTitle && concert.artist, concert.dates?.join(", ")].filter(Boolean).join(" · ")}
                    </p>
                  )}
                </ChatBubble>
              </MessageScrollerItem>
              <MessageScrollerItem className="flex flex-col gap-gutter-md">
                <ArrivalGuideThread
                  venueId={venueId}
                  poster={poster}
                  notices={notices}
                  posts={alertPosts}
                  noticeUrl={concert.noticeUrl}
                  onShowOnMap={showOnMap}
                  onStatus={setGuideStatus}
                />
              </MessageScrollerItem>
              {guideStatus === "done" && (
                <MessageScrollerItem>
                  <ChatBubble role="assistant">
                    <p>Anything else? Type your question below. I can help with:</p>
                    <ul className="mt-gutter-xs list-disc pl-gutter-lg">
                      {ASK_TOPICS.map((topic) => (
                        <li key={topic}>{topic}</li>
                      ))}
                    </ul>
                  </ChatBubble>
                </MessageScrollerItem>
              )}
              {turns.map((turn) => (
                <MessageScrollerItem key={turn.id} messageId={`turn-${turn.id}`} scrollAnchor className="flex flex-col gap-gutter-md">
                  <ChatBubble role="user">{turn.question}</ChatBubble>
                  <ChatBubble role="assistant">
                    {turn.reply.kind === "asking" && <TypingIndicator />}
                    {turn.reply.kind === "error" && (
                      <ErrorState
                        message={turn.reply.error.messageEn}
                        staffPhrase={turn.reply.error.staffPhrase ?? HELP_PHRASE}
                        onRetry={() => void answerTurn(turn.id, turn.question)}
                      />
                    )}
                    {turn.reply.kind === "answered" && <AgentAnswer answer={turn.reply.answer} venue={venue} dates={concert.dates} onShowOnMap={showOnMap} onFollowUp={ask} onRoute={onRoute} />}
                  </ChatBubble>
                </MessageScrollerItem>
              ))}
            </MessageScrollerContent>
          </MessageScrollerViewport>
          <MessageScrollerButton />
        </MessageScroller>
      </MessageScrollerProvider>

      <div className="flex shrink-0 flex-col gap-gutter-sm border-t border-outline-variant bg-surface px-page-margin pt-gutter-sm pb-gutter-md">
        <div className="grid grid-cols-3 gap-gutter-sm">
          <Button variant="secondary" size="sm" onClick={() => setSheet("map")}><MapIcon className="size-4 shrink-0" />Map</Button>
          <Button variant="secondary" size="sm" onClick={() => setSheet("notices")}><MegaphoneIcon className="size-4 shrink-0" />Notices</Button>
          <Button variant="secondary" size="sm" onClick={() => setSheet("alerts")}><BellIcon className="size-4 shrink-0" />Alerts</Button>
        </div>
        <ChatComposer onSend={ask} placeholder="Ask about the venue…" />
      </div>

      <BottomSheet open={sheet === "map"} onClose={closeSheet} title="Venue map">
        <VenueMapCard venueId={venueId} eventId={eventId} focus={mapFocus} />
      </BottomSheet>

      <BottomSheet open={sheet === "notices"} onClose={closeSheet} title="Official notices">
        <div className="flex flex-col gap-gutter-sm">
          {noticesLoading && <Skeleton lines={2} />}
          {!noticesLoading && noticesError && (
            <p role="alert" className="text-body-sm text-error">Couldn&apos;t retrieve the concert and venue information. Retry the search.</p>
          )}
          {!noticesLoading && !noticesError && notices.length === 0 && (
            <p className="text-body-sm text-on-surface-variant">Couldn&apos;t find official notices.</p>
          )}
          {!noticesLoading &&
            notices.map((n) => (
              <a key={n.id} href={n.url} target="_blank" rel="noreferrer" className="flex items-center gap-gutter-sm">
                <Badge tone="brand">{NOTICE_CATEGORY_LABEL[n.category]}</Badge>
                <span className="flex-1 text-body-md text-on-surface">{n.title}</span>
              </a>
            ))}
          <Button variant="secondary" pending={noticesLoading} pendingText="Refreshing…" onClick={refreshNotices}>
            Refresh notices
          </Button>
        </div>
      </BottomSheet>

      <BottomSheet open={sheet === "alerts"} onClose={closeSheet} title="Alerts">
        <div className="flex flex-col gap-gutter-sm">
          {!subscription && <Button onClick={() => setSheet("account")}>Subscribe to the official account</Button>}
          {subscription && alerts.length === 0 && (
            <p className="text-body-sm text-on-surface-variant">No alerts from @{subscription.handle} yet.</p>
          )}
          {alerts.map((a) => (
            <Card key={a.id} className="flex flex-col gap-gutter-xs bg-surface-high">
              <div className="flex items-center gap-gutter-sm">
                <Badge tone="brand">{CATEGORY_LABEL[a.category]}</Badge>
                <span className="flex-1 text-body-md font-semibold">{a.titleEn}</span>
                <span className="text-body-sm text-on-surface-variant">{hhmm(a.post.createdAt)}</span>
              </div>
              <AlertDetail alert={a} />
            </Card>
          ))}
        </div>
      </BottomSheet>

      <BottomSheet open={sheet === "account"} onClose={closeSheet} title="Official account">
        <AccountScreen
          venueId={venueId}
          query={concert.artist ?? poster?.suggestedAccountQuery ?? null}
          onSubscribed={(s) => {
            closeSheet();
            onSubscribed(s);
          }}
          onSkip={closeSheet}
        />
      </BottomSheet>
    </div>
  );
}

function AgentAnswer({ answer, venue, dates, onShowOnMap, onFollowUp, onRoute }: { answer: AgentReply; venue?: Venue; dates?: string[]; onShowOnMap(facilityId: string): void; onFollowUp(question: string): void; onRoute?(origin: Origin, route: Route): void }) {
  if (answer.status === "capabilities") {
    return <p className="text-body-md text-on-surface whitespace-pre-line">{answer.text}</p>;
  }
  if (answer.status === "scope") {
    return <p className="text-body-md text-on-surface whitespace-pre-line">{answer.text}</p>;
  }
  if (answer.action === "nearby" && venue) {
    return <NearbyAnswer venue={venue} kind={answer.query ?? "other"} onShowOnMap={onShowOnMap} />;
  }
  if (answer.action === "change_start" && venue) {
    return (
      <div className="flex flex-col gap-gutter-sm">
        <p className="text-body-md text-on-surface whitespace-pre-line">{answer.text}</p>
        <RouteToPlace key={answer.query} venue={venue} query={answer.query ?? ""} onRoute={onRoute} />
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-gutter-sm">
      {answer.ask ? (
        <>
          <p className="text-body-md text-on-surface whitespace-pre-line">{answer.text}</p>
          <FollowUp ask={answer.ask} dates={dates} answer={(_change, label) => onFollowUp(label)} />
        </>
      ) : answer.grounded ? (
        <>
          <p className="text-body-md text-on-surface whitespace-pre-line">{answer.text}</p>
          {answer.citations.map((c) => (
            <Evidence key={`${c.kind}:${c.refId}:${c.quote}`} citation={c} venue={venue} onShowOnMap={onShowOnMap} />
          ))}
        </>
      ) : (
        <>
          <p className="text-body-md text-on-surface">I don&apos;t have that in the venue info. Show this to staff:</p>
          <StaffPhraseCard {...(answer.staffPhrase ?? HELP_PHRASE)} />
        </>
      )}
      {answer.status === "unavailable" && <p className="text-body-sm text-on-surface-variant">Some sources were unavailable.</p>}
    </div>
  );
}
