"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { pollFailed, pollRetried, pollStarted, pollSucceeded, type PollState } from "@/lib/alerts/pollState";
import type { Alert, AlertsResult, Subscription, VenueId } from "@/types/contracts";

export type AlertsQuery = { handle: string; since: string; venueId: VenueId };
export type AlertsFetcher = (q: AlertsQuery) => Promise<AlertsResult>;

export const DEFAULT_INTERVAL_MS = 60_000;

export type AlertPolling = {
  status: "off" | "watching" | "paused";
  checkedAt: string | null;
  alerts: Alert[];
  fresh: Alert[];
  retry(): void;
};

type Saved = { since: string; alerts: Alert[] };

const storageKey = (s: Subscription) => `choiae.alerts.v1:${s.handle}:${s.subscribedAt}`;

function load(s: Subscription): Saved | null {
  try {
    const raw = localStorage.getItem(storageKey(s));
    return raw ? (JSON.parse(raw) as Saved) : null;
  } catch {
    return null;
  }
}

function save(s: Subscription, p: PollState) {
  try {
    localStorage.setItem(storageKey(s), JSON.stringify({ since: p.since, alerts: p.alerts } satisfies Saved));
  } catch {
    return;
  }
}

export async function fetchAlertsFromApi(q: AlertsQuery): Promise<AlertsResult> {
  const params = new URLSearchParams({ handle: q.handle, since: q.since, venueId: q.venueId });
  const res = await fetch(`/api/alerts?${params}`);
  if (!res.ok) throw new Error(`alerts ${res.status}`);
  return (await res.json()) as AlertsResult;
}

export function useAlertPolling(
  subscription: Subscription | undefined,
  { fetcher = fetchAlertsFromApi, intervalMs = DEFAULT_INTERVAL_MS }: { fetcher?: AlertsFetcher; intervalMs?: number } = {},
): AlertPolling {
  const [state, setState] = useState<PollState | null>(null);
  const stateRef = useRef<PollState | null>(null);
  const [retries, setRetries] = useState(0);

  const commit = useCallback(
    (next: PollState) => {
      stateRef.current = next;
      setState(next);
      if (subscription) save(subscription, next);
    },
    [subscription],
  );

  useEffect(() => {
    if (!subscription) {
      stateRef.current = null;
      setState(null);
      return;
    }
    const saved = load(subscription);
    const start = pollStarted(subscription.subscribedAt, saved?.alerts ?? [], saved?.since);
    stateRef.current = start;
    setState(start);
  }, [subscription]);

  useEffect(() => {
    if (!subscription) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let alive = true;

    const tick = async () => {
      timer = undefined;
      const s = stateRef.current;
      if (!alive || !s || s.paused || document.visibilityState === "hidden") return;
      try {
        const r = await fetcher({ handle: subscription.handle, since: s.since, venueId: subscription.venueId });
        if (!alive) return;
        commit(pollSucceeded(stateRef.current ?? s, r));
      } catch {
        if (!alive) return;
        commit(pollFailed(stateRef.current ?? s));
      }
      if (alive && !stateRef.current?.paused && document.visibilityState !== "hidden") timer = setTimeout(tick, intervalMs);
    };

    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        if (timer) clearTimeout(timer);
        timer = undefined;
      } else if (!timer) {
        void tick();
      }
    };

    void tick();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [subscription, fetcher, intervalMs, retries, commit]);

  const retry = useCallback(() => {
    const s = stateRef.current;
    if (!s) return;
    commit(pollRetried(s));
    setRetries((n) => n + 1);
  }, [commit]);

  if (!subscription || !state) return { status: "off", checkedAt: null, alerts: [], fresh: [], retry };
  return { status: state.paused ? "paused" : "watching", checkedAt: state.checkedAt, alerts: state.alerts, fresh: state.fresh, retry };
}
