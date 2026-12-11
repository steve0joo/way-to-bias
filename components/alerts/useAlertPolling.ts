"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { pollAcknowledged, pollFailed, pollRetried, pollStarted, pollSucceeded, type PollState } from "@/lib/alerts/pollState";
import { fetchApi } from "@/lib/http/fetchApi";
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
  acknowledge(id: string): void;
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

export function fetchAlertsFromApi(q: AlertsQuery): Promise<AlertsResult> {
  return fetchApi<AlertsResult>(`/api/alerts?${new URLSearchParams({ handle: q.handle, since: q.since, venueId: q.venueId })}`);
}

export function savedAlerts(s: Subscription): Alert[] {
  return load(s)?.alerts ?? [];
}

const isHidden = () => document.visibilityState === "hidden";

function initial(s: Subscription): PollState {
  const saved = load(s);
  return pollStarted(s.subscribedAt, saved?.alerts ?? [], saved?.since);
}

type Keyed = { key: string; state: PollState };

export function useAlertPolling(
  subscription: Subscription | undefined,
  { fetcher = fetchAlertsFromApi, intervalMs = DEFAULT_INTERVAL_MS }: { fetcher?: AlertsFetcher; intervalMs?: number } = {},
): AlertPolling {
  const key = subscription ? storageKey(subscription) : null;
  const ref = useRef<Keyed | null>(null);
  const [snapshot, setSnapshot] = useState<Keyed | null>(null);
  const [retries, setRetries] = useState(0);

  const current = useCallback((): PollState | null => {
    if (!subscription || !key) return null;
    if (ref.current?.key !== key) ref.current = { key, state: initial(subscription) };
    return ref.current.state;
  }, [subscription, key]);

  const commit = useCallback(
    (next: PollState) => {
      if (!subscription || !key) return;
      ref.current = { key, state: next };
      setSnapshot(ref.current);
      save(subscription, next);
    },
    [subscription, key],
  );

  useEffect(() => {
    if (!subscription) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let alive = true;

    const tick = async () => {
      timer = undefined;
      const s = current();
      if (!alive || !s || s.paused || isHidden()) return;
      try {
        const r = await fetcher({ handle: subscription.handle, since: s.since, venueId: subscription.venueId });
        if (!alive) return;
        commit(pollSucceeded(current() ?? s, r));
      } catch {
        if (!alive) return;
        commit(pollFailed(current() ?? s));
      }
      if (alive && !current()?.paused && !isHidden()) timer = setTimeout(tick, intervalMs);
    };

    const onVisibility = () => {
      if (isHidden()) {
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
  }, [subscription, fetcher, intervalMs, retries, commit, current]);

  const retry = useCallback(() => {
    const s = current();
    if (!s) return;
    commit(pollRetried(s));
    setRetries((n) => n + 1);
  }, [commit, current]);

  const acknowledge = useCallback(
    (id: string) => {
      const s = current();
      if (s) commit(pollAcknowledged(s, id));
    },
    [commit, current],
  );

  const [mounted] = useState(() => (subscription && key ? { key, state: initial(subscription) } : null));
  const shown = snapshot?.key === key ? snapshot : mounted?.key === key ? mounted : null;
  const state = shown?.state ?? null;
  if (!state) return { status: "off", checkedAt: null, alerts: [], fresh: [], retry, acknowledge };
  return { status: state.paused ? "paused" : "watching", checkedAt: state.checkedAt, alerts: state.alerts, fresh: state.fresh, retry, acknowledge };
}
