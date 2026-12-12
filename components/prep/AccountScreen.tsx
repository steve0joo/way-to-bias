"use client";

import { useCallback, useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { ButtonGroup } from "@/components/ui/ButtonGroup";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { DisplayTitle } from "@/components/ui/DisplayTitle";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/Input";
import { ScreenBand } from "@/components/ui/ScreenBand";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle, itemChevronClass, itemOverTargetClass, itemTargetClass } from "@/components/ui/Item";
import { ChevronRightIcon, ExternalLinkIcon } from "@/components/ui/icons";
import { SkeletonShape } from "@/components/ui/Skeleton";
import { ApiRequestError, fetchApi } from "@/lib/http/fetchApi";
import type { ApiError, Subscription, VenueId, XAccountCandidate, XAccountSearchResult } from "@/types/contracts";

export type AccountScreenProps = {
  venueId: VenueId;
  query: string | null;
  onSubscribed(sub: Subscription): void;
  onSkip(): void;
};

type View =
  | { kind: "idle" }
  | { kind: "searching"; q: string }
  | { kind: "results"; result: XAccountSearchResult; q: string }
  | { kind: "error"; error: ApiError["error"] };

export function accountsPath(text: string, venueId: VenueId): string {
  const t = text.trim();
  const params: Record<string, string> = t.startsWith("@") ? { handle: t.slice(1), venueId } : { q: t, venueId };
  return `/api/x/accounts?${new URLSearchParams(params)}`;
}

const postTime = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "Asia/Seoul",
});

function formatPostTime(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : `${postTime.format(date)} KST`;
}

function foundSentence(count: number, q: string): string {
  return `${count} ${count === 1 ? "account" : "accounts"} found for “${q}”`;
}

function toError(e: unknown): ApiError["error"] {
  return e instanceof ApiRequestError ? e.error : { code: "INTERNAL", messageEn: "Something went wrong. Please try again.", retryable: true };
}

export function AccountScreen({ venueId, query, onSubscribed, onSkip }: AccountScreenProps) {
  const [text, setText] = useState(query ?? "");
  const [view, setView] = useState<View>(query?.trim() ? { kind: "searching", q: query.trim() } : { kind: "idle" });
  const [picked, setPicked] = useState<XAccountCandidate | null>(null);

  const load = useCallback(
    (q: string, isCurrent: () => boolean = () => true) =>
      fetchApi<XAccountSearchResult>(accountsPath(q, venueId)).then(
        (result) => {
          if (isCurrent()) setView({ kind: "results", result, q: q.trim() });
        },
        (e: unknown) => {
          if (isCurrent()) setView({ kind: "error", error: toError(e) });
        },
      ),
    [venueId],
  );

  function search(q: string) {
    if (!q.trim()) return;
    setPicked(null);
    setView({ kind: "searching", q: q.trim() });
    void load(q);
  }

  const [initialQuery] = useState(query?.trim() ?? "");
  useEffect(() => {
    if (!initialQuery) return;
    let current = true;
    void load(initialQuery, () => current);
    return () => {
      current = false;
    };
  }, [initialQuery, load]);

  function subscribe(c: XAccountCandidate) {
    onSubscribed({ userId: c.userId, handle: c.handle, displayName: c.displayName, venueId, subscribedAt: new Date().toISOString() });
  }

  return (
    <div className="flex flex-1 flex-col gap-gutter-md p-section">
      {picked ? (
        <CandidateDetail candidate={picked} onBack={() => setPicked(null)} onSubscribe={() => subscribe(picked)} onSkip={onSkip} />
      ) : (
        <>
          <DisplayTitle>Find the official account</DisplayTitle>
          <form
            className="flex flex-col gap-gutter-sm"
            onSubmit={(e) => {
              e.preventDefault();
              search(text);
            }}
          >
            <Input label="Artist or @handle" value={text} onChange={setText} />
            <Button type="submit" disabled={!text.trim()} pending={view.kind === "searching"} pendingText="Searching…">Search</Button>
          </form>
          {view.kind === "searching" && <Searching q={view.q} />}
          {view.kind === "error" && <ErrorState message={view.error.messageEn} staffPhrase={view.error.staffPhrase} onRetry={() => search(text)} />}
          {view.kind === "results" && view.result.candidates.length === 0 && (
            <p className="text-body-md text-on-surface">No accounts found. Type the exact @handle.</p>
          )}
          {view.kind === "results" && view.result.candidates.length > 0 && (
            <section className="flex flex-col gap-gutter-sm">
              <p className="text-body-sm font-semibold text-on-surface-variant">{foundSentence(view.result.candidates.length, view.q)}</p>
              <ItemGroup aria-label="Accounts on X">
                {view.result.candidates.map((c) => (
                  <CandidateItem key={c.handle} candidate={c} onOpen={() => setPicked(c)} />
                ))}
              </ItemGroup>
            </section>
          )}
        </>
      )}
      {!picked && <Button variant="outline" className="mt-auto" onClick={onSkip}>Skip for now</Button>}
    </div>
  );
}

function Searching({ q }: { q: string }) {
  return (
    <section className="flex flex-col gap-gutter-sm">
      <div role="status" className="flex flex-col">
        <p className="text-body-md font-semibold text-on-surface">Searching X for “{q}”…</p>
        <p className="text-body-sm text-on-surface-variant">Checking profiles, checkmarks and recent posts.</p>
      </div>
      <ul data-testid="account-skeleton" aria-hidden="true" className="flex flex-col divide-y divide-outline-variant overflow-hidden rounded-lg border border-outline-variant">
        {[0, 1, 2].map((row) => (
          <li key={row} data-slot="skeleton-row" className="flex items-start gap-gutter-md p-gutter-lg">
            <SkeletonShape className="size-10 rounded-full" />
            <div className="flex flex-1 flex-col gap-gutter-sm">
              <SkeletonShape className="h-4 w-1/2 rounded-sm" />
              <SkeletonShape className="h-3 w-1/3 rounded-sm" />
              <div className="flex gap-gutter-xs">
                <SkeletonShape className="h-5 w-24 rounded-sm" />
                <SkeletonShape className="h-5 w-16 rounded-sm" />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function CandidateItem({ candidate: c, onOpen }: { candidate: XAccountCandidate; onOpen(): void }) {
  return (
    <Item interactive>
      <ItemMedia>
        <Avatar src={c.avatarUrl} name={c.displayName} />
      </ItemMedia>
      <ItemContent className="gap-gutter-sm">
        <button type="button" onClick={onOpen} className={`flex min-h-touch flex-col justify-center ${itemTargetClass}`}>
          <ItemTitle>{c.displayName}</ItemTitle>
          <ItemDescription>@{c.handle}</ItemDescription>
        </button>
        {c.bio && <p className="line-clamp-2 text-body-sm text-on-surface">{c.bio}</p>}
        {c.signalsEn.length > 0 && (
          <ul aria-label="Why it may be official" className="flex flex-wrap gap-gutter-xs">
            {c.signalsEn.map((s) => (
              <li key={s}>
                <Badge tone="brand">{s}</Badge>
              </li>
            ))}
          </ul>
        )}
        <a
          href={c.profileUrl}
          target="_blank"
          rel="noreferrer"
          className={`flex min-h-touch items-center gap-gutter-xs self-start text-body-sm font-medium underline underline-offset-4 hover:text-on-surface-variant ${itemOverTargetClass}`}
        >
          Open on X
          <ExternalLinkIcon className="size-4" />
        </a>
      </ItemContent>
      <ItemActions className="self-center">
        <ChevronRightIcon className={`size-5 text-on-surface-variant ${itemChevronClass}`} />
      </ItemActions>
    </Item>
  );
}

function CandidateDetail({
  candidate: c,
  onBack,
  onSubscribe,
  onSkip,
}: {
  candidate: XAccountCandidate;
  onBack(): void;
  onSubscribe(): void;
  onSkip(): void;
}) {
  const questionId = useId();
  return (
    <>
      <ScreenBand tone="candy" round="all" className="flex flex-col gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <Avatar src={c.avatarUrl} name={c.displayName} className="size-14" />
          <div className="flex min-w-0 flex-1 flex-col">
            <p className="text-title-lg font-semibold leading-tight [overflow-wrap:break-word]">{c.displayName}</p>
            <p className="text-body-md">@{c.handle}</p>
          </div>
        </div>
        <a
          href={c.profileUrl}
          target="_blank"
          rel="noreferrer"
          className="flex min-h-touch items-center justify-center gap-gutter-xs rounded-full bg-surface px-gutter-lg text-body-sm font-semibold text-on-surface transition-colors duration-120 ease-out hover:bg-surface-low active:bg-primary-container"
        >
          Open on X
          <ExternalLinkIcon className="size-4" />
        </a>
      </ScreenBand>
      <section className="flex flex-col gap-gutter-sm">
        <p className="text-title-md font-semibold">Recent posts</p>
        {c.recentPosts.length === 0 ? (
          <p className="text-body-md text-on-surface-variant">No recent posts found.</p>
        ) : (
          <ItemGroup aria-label="Recent posts">
            {c.recentPosts.map((p) => {
              const time = formatPostTime(p.createdAt);
              return (
                <Item key={p.id} interactive>
                  <ItemContent>
                    <p className="text-body-md leading-relaxed text-on-surface [overflow-wrap:anywhere]">{p.text}</p>
                    <ItemDescription className="flex items-center gap-gutter-xs">
                      <time dateTime={p.createdAt}>{time}</time>
                      <span aria-hidden="true">·</span>
                      <a href={p.url} target="_blank" rel="noreferrer" aria-label={`Open post on X, ${time}`} className={`font-medium text-on-surface underline underline-offset-4 ${itemTargetClass}`}>
                        Open post
                      </a>
                    </ItemDescription>
                  </ItemContent>
                  <ItemActions className="self-center">
                    <ExternalLinkIcon className={`size-5 text-on-surface-variant ${itemChevronClass}`} />
                  </ItemActions>
                </Item>
              );
            })}
          </ItemGroup>
        )}
      </section>
      <div className="mt-auto flex flex-col gap-gutter-sm pt-gutter-md">
        <DisplayTitle id={questionId}>Is this the official account?</DisplayTitle>
        <ButtonGroup aria-labelledby={questionId}>
          <Button size="lg" onClick={onSubscribe}>Yes, subscribe</Button>
          <Button variant="outline" onClick={onBack}>Back to results</Button>
          <Button variant="outline" onClick={onSkip}>Skip for now</Button>
        </ButtonGroup>
      </div>
    </>
  );
}
