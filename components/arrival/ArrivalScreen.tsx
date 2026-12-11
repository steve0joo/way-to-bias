"use client";

import { useState } from "react";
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
import { NOTICE_CATEGORY_LABEL, requestNotices, savedNotices } from "./officialNotices";
import { getVenue } from "@/lib/venues";
import type { ApiError, Citation, KoText, OfficialNotice, QaAnswer, QaRequest, Subscription, Venue, VenueId } from "@/types/contracts";

export type ArrivalScreenProps = {
  venueId: VenueId;
  subscription?: Subscription;
  noticeUrl?: string;
  onSubscribed(sub: Subscription): void;
};

export const SUGGESTED_QUESTIONS = [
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

export function ArrivalScreen({ venueId, subscription, noticeUrl, onSubscribed }: ArrivalScreenProps) {
  const venue = getVenue(venueId);
  const [text, setText] = useState("");
  const [view, setView] = useState<View>({ kind: "idle" });
  const [sheetOpen, setSheetOpen] = useState(false);
  const [alerts] = useState(() => (subscription ? savedAlerts(subscription) : []));
  const [notices, setNotices] = useState<OfficialNotice[]>(() => savedNotices(venueId));
  const [noticesLoading, setNoticesLoading] = useState(false);

  function refreshNotices() {
    setNoticesLoading(true);
    const event = venue?.events[0];
    requestNotices({
      venueId,
      ...(event && { artist: event.artist, eventTitle: event.title.en, dates: event.dates }),
      ...(noticeUrl && { noticeUrl }),
    })
      .then(setNotices, () => undefined)
      .finally(() => setNoticesLoading(false));
  }

  async function ask(question: string) {
    const q = question.trim();
    if (!q) return;
    setView({ kind: "asking" });
    const body: QaRequest = {
      venueId,
      question: q,
      officialPosts: alerts.map((a) => a.post).slice(0, 20),
      ...(noticeUrl && { noticeUrl }),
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
        {view.kind === "answered" && <Answer answer={view.answer} venue={venue} />}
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
          query={venue?.events[0]?.artist ?? null}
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

function Answer({ answer, venue }: { answer: QaAnswer; venue?: Venue }) {
  return (
    <div className="flex flex-col gap-gutter-sm">
      {answer.grounded ? (
        <>
          <p className="text-body-md text-on-surface">{answer.answerEn}</p>
          {answer.citations.map((c) => (
            <Evidence key={`${c.kind}:${c.refId}:${c.quote}`} citation={c} venue={venue} />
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

function Evidence({ citation: c, venue }: { citation: Citation; venue?: Venue }) {
  const source = c.kind === "venue" ? venueSource(venue, c.refId) : null;
  const label = EVIDENCE_LABEL[c.kind] ?? source?.name ?? "Venue info";
  return (
    <Card className="flex flex-col gap-gutter-xs bg-surface-high">
      <p className="text-label-md font-semibold text-on-surface-variant">{label}</p>
      <blockquote lang="ko" className="border-l-2 border-outline-variant pl-gutter-sm text-body-md">{c.quote}</blockquote>
      {source && <p className="text-body-sm text-on-surface-variant">{`${source.sourceLabel} · checked ${source.checkedAt}`}</p>}
      {c.url && (
        <a href={c.url} target="_blank" rel="noreferrer" className="text-body-sm font-semibold text-primary">
          {c.kind === "x_post" ? "Open on X" : c.kind === "official_notice" ? "Open notice" : "Open source"}
        </a>
      )}
    </Card>
  );
}

const EVIDENCE_LABEL: Partial<Record<Citation["kind"], string>> = {
  x_post: "Official X post",
  notice_page: "Ticket page",
  official_notice: "Official notice",
};

function venueSource(venue: Venue | undefined, refId: string) {
  if (!venue) return null;
  const f = venue.facilities.find((x) => x.id === refId);
  if (f) return { name: f.name.en, sourceLabel: f.source.label, checkedAt: f.source.checkedAt };
  for (const e of venue.events) {
    if (e.id === refId) return { name: e.title.en, sourceLabel: e.source.label, checkedAt: e.source.checkedAt };
    const g = e.goods.find((x) => x.id === refId);
    if (g) return { name: g.name.en, sourceLabel: e.source.label, checkedAt: e.source.checkedAt };
  }
  return null;
}
