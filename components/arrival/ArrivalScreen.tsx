"use client";

import { useEffect, useState } from "react";
import { AlertDetail, CATEGORY_LABEL, hhmm } from "@/components/alerts/AlertBanner";
import { savedAlerts } from "@/components/alerts/useAlertPolling";
import { AccountScreen } from "@/components/prep/AccountScreen";
import { Badge } from "@/components/ui/Badge";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { StaffPhraseCard } from "@/components/ui/StaffPhraseCard";
import { ApiRequestError, fetchApi } from "@/lib/http/fetchApi";
import { ArrivalGuideCard } from "./ArrivalGuideCard";
import { Evidence } from "./Evidence";
import { VenueMapCard, type MapFocus } from "./VenueMapCard";
import { NOTICE_CATEGORY_LABEL, pendingNotices, requestNotices, savedNotices } from "./officialNotices";
import { loadState } from "@/lib/state/storage";
import { getVenue } from "@/lib/venues";
import { concertFromPoster, concertKey, matchingEventId, venueForEvent } from "@/lib/venues/concert";
import type { ConcertContext, PosterReadResult, ApiError, KoText, OfficialNotice, QaAnswer, QaRequest, Subscription, Venue, VenueId } from "@/types/contracts";

export type ArrivalScreenProps = {
  venueId: VenueId;
  poster?: PosterReadResult;
  subscription?: Subscription;
  noticeUrl?: string;
  onSubscribed(sub: Subscription): void;
};

export const SUGGESTED_QUESTIONS = [
  "Where can I pick up my ticket?",
  "Where's the nearest restroom?",
  "Where's the fan club booth?",
  "Where can I buy MD?",
  "What MD is sold?",
  "Is there a locker?",
];

const HELP_PHRASE: KoText = { ko: "도움이 필요해요. 안내 데스크가 어디예요?", en: "I need help. Where is the information desk?" };

type View =
  | { kind: "idle" }
  | { kind: "asking" }
  | { kind: "answered"; answer: QaAnswer }
  | { kind: "error"; error: ApiError["error"]; question: string };

function savedPoster(venueId: VenueId): PosterReadResult | undefined {
  const state = loadState(localStorage);
  return state.venueId === venueId ? state.poster : undefined;
}

export function ArrivalScreen(props: ArrivalScreenProps) {
  const [fallback] = useState(() => (props.poster ? undefined : savedPoster(props.venueId)));
  const poster = props.poster ?? fallback;
  const concert = concertFromPoster(props.venueId, poster, props.noticeUrl);
  return <ConcertArrival key={concertKey(concert)} {...props} poster={poster} concert={concert} />;
}

function ConcertArrival({ venueId, poster, subscription, concert, onSubscribed }: ArrivalScreenProps & { concert: ConcertContext }) {
  const key = concertKey(concert);
  const data = getVenue(venueId);
  const eventId = data && matchingEventId(data, concert);
  const venue = data && venueForEvent(data, eventId);
  const [text, setText] = useState("");
  const [view, setView] = useState<View>({ kind: "idle" });
  const [sheetOpen, setSheetOpen] = useState(false);
  const [alerts] = useState(() => (subscription ? savedAlerts(subscription) : []));
  const [alertPosts] = useState(() => alerts.map((a) => a.post));
  const [notices, setNotices] = useState<OfficialNotice[]>(() => savedNotices(key));
  const [initialSearch] = useState(() => pendingNotices(key));
  const [noticesLoading, setNoticesLoading] = useState(Boolean(initialSearch));
  useEffect(() => {
    if (!initialSearch) return;
    let active = true;
    initialSearch.then((found) => {
      if (active) setNotices(found);
    }, () => undefined).finally(() => {
      if (active) setNoticesLoading(false);
    });
    return () => { active = false; };
  }, [initialSearch]);
  const [mapFocus, setMapFocus] = useState<MapFocus | undefined>(undefined);
  const showOnMap = (facilityId: string) => setMapFocus({ facilityId, at: Date.now() });

  function refreshNotices() {
    setNoticesLoading(true);
    requestNotices(concert)
      .then(setNotices, () => undefined)
      .finally(() => setNoticesLoading(false));
  }

  async function ask(question: string) {
    const q = question.trim();
    if (!q) return;
    setView({ kind: "asking" });
    const body: QaRequest = {
      ...concert,
      question: q,
      officialPosts: alerts.map((a) => a.post).slice(0, 20),
      ...(notices.length > 0 && { officialNotices: notices }),
    };
    try {
      setView({ kind: "answered", answer: await fetchApi<QaAnswer>("/api/qa", { method: "POST", body }) });
    } catch (e) {
      const error = e instanceof ApiRequestError ? e.error : { code: "INTERNAL" as const, messageEn: "Something went wrong. Please try again.", retryable: true };
      setView({ kind: "error", error, question: q });
    }
  }

  return (
    <div className="flex flex-col gap-gutter-md">
      {(concert.artist || concert.eventTitle) && (
        <div>
          <p className="text-title-md">{concert.eventTitle || concert.artist}</p>
          <p className="text-body-sm text-on-surface-variant">
            {[concert.eventTitle && concert.artist, concert.dates?.join(", ")].filter(Boolean).join(" · ")}
          </p>
        </div>
      )}
      <ArrivalGuideCard venueId={venueId} poster={poster} notices={notices} posts={alertPosts} noticeUrl={concert.noticeUrl} onShowOnMap={showOnMap} />
      <VenueMapCard venueId={venueId} eventId={eventId} focus={mapFocus} />
      <Card className="flex flex-col gap-gutter-md">
        <h1 className="text-title-lg">You&apos;ve arrived{venue ? ` at ${venue.name.en}` : ""}</h1>
        <div className="flex flex-wrap gap-gutter-xs">
          {SUGGESTED_QUESTIONS.map((q) => (
            <Button key={q} variant="secondary" onClick={() => void ask(q)}>
              {q}
            </Button>
          ))}
        </div>
        <form
          className="flex flex-col gap-gutter-sm"
          onSubmit={(e) => {
            e.preventDefault();
            void ask(text);
          }}
        >
          <Input label="Ask about the venue" value={text} onChange={setText} />
          <Button type="submit" disabled={!text.trim()}>Ask</Button>
        </form>
        {view.kind === "asking" && <Skeleton lines={3} />}
        {view.kind === "error" && (
          <ErrorState message={view.error.messageEn} staffPhrase={view.error.staffPhrase ?? HELP_PHRASE} onRetry={() => void ask(view.question)} />
        )}
        {view.kind === "answered" && <Answer answer={view.answer} venue={venue} onShowOnMap={showOnMap} />}
      </Card>

      <Card className="flex flex-col gap-gutter-sm">
        <h2 className="text-title-md">Official notices</h2>
        {noticesLoading && <Skeleton lines={2} />}
        {!noticesLoading && notices.length === 0 && (
          <p className="text-body-sm text-on-surface-variant">Couldn&apos;t find official notices.</p>
        )}
        {!noticesLoading &&
          notices.map((n) => (
            <a key={n.id} href={n.url} target="_blank" rel="noreferrer" className="flex items-center gap-gutter-sm">
              <Badge tone="brand">{NOTICE_CATEGORY_LABEL[n.category]}</Badge>
              <span className="flex-1 text-body-md text-on-surface">{n.title}</span>
            </a>
          ))}
        <Button variant="secondary" disabled={noticesLoading} onClick={refreshNotices}>
          Refresh notices
        </Button>
      </Card>

      <Card className="flex flex-col gap-gutter-sm">
        <h2 className="text-title-md">Alerts</h2>
        {!subscription && <Button onClick={() => setSheetOpen(true)}>Subscribe to the official account</Button>}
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
      </Card>

      <BottomSheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="Official account">
        <AccountScreen
          venueId={venueId}
          query={concert.artist ?? poster?.suggestedAccountQuery ?? null}
          onSubscribed={(s) => {
            setSheetOpen(false);
            onSubscribed(s);
          }}
          onSkip={() => setSheetOpen(false)}
        />
      </BottomSheet>
    </div>
  );
}

function Answer({ answer, venue, onShowOnMap }: { answer: QaAnswer; venue?: Venue; onShowOnMap(facilityId: string): void }) {
  return (
    <div className="flex flex-col gap-gutter-sm">
      {answer.grounded ? (
        <>
          <p className="text-body-md text-on-surface">{answer.answerEn}</p>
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
      {answer.noticeStatus === "unavailable" && <p className="text-body-sm text-on-surface-variant">Couldn&apos;t read the ticket page.</p>}
    </div>
  );
}
