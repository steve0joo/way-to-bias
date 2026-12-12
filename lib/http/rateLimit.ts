import { apiErrorResponse } from "./apiError";
import type { KoText } from "@/types/contracts";

export type RateLimitResult = { ok: true } | { ok: false; retryAfterSec: number };

type Options = { limit: number; windowMs: number; maxKeys?: number };
type Window = { start: number; count: number };

export function createRateLimiter({ limit, windowMs, maxKeys = 10_000 }: Options) {
  const windows = new Map<string, Window>();
  const retryAfter = (start: number, now: number) => Math.max(1, Math.ceil((start + windowMs - now) / 1000));
  const expired = (w: Window, now: number) => now - w.start >= windowMs;

  function prune(now: number) {
    for (const [key, w] of windows) if (expired(w, now)) windows.delete(key);
  }

  function check(key: string, now: number): RateLimitResult {
    const current = windows.get(key);
    if (current && !expired(current, now)) {
      if (current.count >= limit) return { ok: false, retryAfterSec: retryAfter(current.start, now) };
      current.count += 1;
      return { ok: true };
    }
    if (!current && windows.size >= maxKeys) {
      prune(now);
      if (windows.size >= maxKeys) {
        const oldest = Math.min(...[...windows.values()].map((w) => w.start));
        return { ok: false, retryAfterSec: retryAfter(oldest, now) };
      }
    }
    windows.set(key, { start: now, count: 1 });
    return { ok: true };
  }

  return { check, size: () => windows.size, reset: () => windows.clear() };
}

export function clientKey(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || req.headers.get("x-real-ip")?.trim() || "unknown";
}

export const costlyRouteLimiter = createRateLimiter({ limit: 10, windowMs: 60_000 });

export function rejectOverQuota(req: Request, now: number, staffPhrase: KoText): Response | null {
  const result = costlyRouteLimiter.check(clientKey(req), now);
  if (result.ok) return null;
  const res = apiErrorResponse("RATE_LIMITED", "Too many requests. Please wait a moment and try again.", { staffPhrase });
  res.headers.set("retry-after", String(result.retryAfterSec));
  return res;
}
