"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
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
  | { kind: "searching" }
  | { kind: "results"; result: XAccountSearchResult }
  | { kind: "error"; error: ApiError["error"] };

export function accountsPath(text: string, venueId: VenueId): string {
  const t = text.trim();
  const params: Record<string, string> = t.startsWith("@") ? { handle: t.slice(1), venueId } : { q: t, venueId };
  return `/api/x/accounts?${new URLSearchParams(params)}`;
}

function toError(e: unknown): ApiError["error"] {
  return e instanceof ApiRequestError ? e.error : { code: "INTERNAL", messageEn: "Something went wrong. Please try again.", retryable: true };
}

export function AccountScreen({ venueId, query, onSubscribed, onSkip }: AccountScreenProps) {
  const [text, setText] = useState(query ?? "");
  const [view, setView] = useState<View>(query?.trim() ? { kind: "searching" } : { kind: "idle" });
  const [picked, setPicked] = useState<XAccountCandidate | null>(null);

  const load = useCallback(
    (q: string, isCurrent: () => boolean = () => true) =>
      fetchApi<XAccountSearchResult>(accountsPath(q, venueId)).then(
        (result) => {
          if (isCurrent()) setView({ kind: "results", result });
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
    setView({ kind: "searching" });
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
    <Card className="flex flex-col gap-gutter-md">
      <h1 className="text-title-lg">Find the official account</h1>
      {picked ? (
        <CandidateDetail candidate={picked} onBack={() => setPicked(null)} onSubscribe={() => subscribe(picked)} />
      ) : (
        <>
          <form
            className="flex flex-col gap-gutter-sm"
            onSubmit={(e) => {
              e.preventDefault();
              search(text);
            }}
          >
            <Input label="Artist or @handle" value={text} onChange={setText} />
            <Button type="submit" disabled={!text.trim()}>Search</Button>
          </form>
          {view.kind === "searching" && <Skeleton lines={4} />}
          {view.kind === "error" && <ErrorState message={view.error.messageEn} staffPhrase={view.error.staffPhrase} onRetry={() => search(text)} />}
          {view.kind === "results" && view.result.candidates.length === 0 && (
            <p className="text-body-md text-on-surface">No accounts found. Type the exact @handle.</p>
          )}
          {view.kind === "results" &&
            view.result.candidates.map((c) => <CandidateCard key={c.handle} candidate={c} onOpen={() => setPicked(c)} />)}
        </>
      )}
      <Button variant="ghost" onClick={onSkip}>Skip for now</Button>
    </Card>
  );
}

function CandidateCard({ candidate: c, onOpen }: { candidate: XAccountCandidate; onOpen(): void }) {
  return (
    <Card className="flex flex-col gap-gutter-xs bg-surface-high">
      <button type="button" onClick={onOpen} className="flex items-center gap-gutter-sm text-left">
        {/* eslint-disable-next-line @next/next/no-img-element -- X 프로필 이미지는 외부 주소라 next/image 설정 없이 그대로 보인다 */}
        {c.avatarUrl && <img src={c.avatarUrl} alt="" className="size-10 rounded-full" />}
        <span className="flex flex-col">
          <span className="text-title-md text-on-surface">{c.displayName}</span>
          <span className="text-body-sm text-on-surface-variant">@{c.handle}</span>
        </span>
      </button>
      {c.bio && <p className="text-body-sm text-on-surface">{c.bio}</p>}
      {c.signalsEn.length > 0 && (
        <ul className="list-disc pl-gutter-lg text-body-sm text-on-surface-variant">
          {c.signalsEn.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      )}
      <a href={c.profileUrl} target="_blank" rel="noreferrer" className="text-body-sm font-semibold text-primary">Open on X</a>
    </Card>
  );
}

function CandidateDetail({ candidate: c, onBack, onSubscribe }: { candidate: XAccountCandidate; onBack(): void; onSubscribe(): void }) {
  return (
    <div className="flex flex-col gap-gutter-md">
      <div>
        <p className="text-title-md text-on-surface">{c.displayName}</p>
        <p className="text-body-sm text-on-surface-variant">@{c.handle}</p>
      </div>
      {c.recentPosts.length === 0 ? (
        <p className="text-body-sm text-on-surface-variant">No recent posts found.</p>
      ) : (
        c.recentPosts.map((p) => (
          <Card key={p.id} className="flex flex-col gap-gutter-xs bg-surface-high">
            <p className="text-body-md text-on-surface">{p.text}</p>
            <p className="text-body-sm text-on-surface-variant">{p.createdAt}</p>
            <a href={p.url} target="_blank" rel="noreferrer" className="text-body-sm font-semibold text-primary">Open on X</a>
          </Card>
        ))
      )}
      <p className="text-body-md font-semibold">Is this the official account?</p>
      <Button onClick={onSubscribe}>Yes, subscribe</Button>
      <Button variant="ghost" onClick={onBack}>Back to results</Button>
    </div>
  );
}
