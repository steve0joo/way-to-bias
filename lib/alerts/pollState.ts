import type { Alert, AlertsResult } from "@/types/contracts";

export const MAX_FAILURES = 3;

export type PollState = {
  since: string;
  checkedAt: string | null;
  alerts: Alert[];
  fresh: Alert[];
  failures: number;
  paused: boolean;
};

export function pollStarted(subscribedAt: string, saved: Alert[] = [], savedSince?: string): PollState {
  return { since: savedSince ?? subscribedAt, checkedAt: null, alerts: saved, fresh: [], failures: 0, paused: false };
}

export function pollSucceeded(s: PollState, r: AlertsResult): PollState {
  const seen = new Set(s.alerts.map((a) => a.id));
  const fresh: Alert[] = [];
  for (const a of r.alerts) {
    if (seen.has(a.id)) continue;
    seen.add(a.id);
    fresh.push(a);
  }
  return { ...s, since: r.checkedAt, checkedAt: r.checkedAt, alerts: [...fresh, ...s.alerts], fresh: [...fresh, ...s.fresh], failures: 0, paused: false };
}

export function pollFailed(s: PollState): PollState {
  const failures = s.failures + 1;
  return { ...s, failures, paused: failures >= MAX_FAILURES };
}

export function pollAcknowledged(s: PollState, id: string): PollState {
  return { ...s, fresh: s.fresh.filter((a) => a.id !== id) };
}

export function pollRetried(s: PollState): PollState {
  return { ...s, failures: 0, paused: false };
}
