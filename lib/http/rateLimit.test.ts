import { describe, expect, it } from "vitest";
import { clientKey, createRateLimiter } from "./rateLimit";

const limiter = () => createRateLimiter({ limit: 3, windowMs: 60_000 });

describe("createRateLimiter", () => {
  it("allows up to the limit inside one window", () => {
    const l = limiter();
    expect([0, 1, 2].map((t) => l.check("a", t).ok)).toEqual([true, true, true]);
  });

  it("blocks the next request and says how long to wait", () => {
    const l = limiter();
    [0, 1, 2].forEach((t) => l.check("a", t));
    expect(l.check("a", 10_000)).toEqual({ ok: false, retryAfterSec: 50 });
  });

  it("counts each key on its own", () => {
    const l = limiter();
    [0, 1, 2].forEach((t) => l.check("a", t));
    expect(l.check("b", 3).ok).toBe(true);
  });

  it("allows again once the window has passed", () => {
    const l = limiter();
    [0, 1, 2].forEach((t) => l.check("a", t));
    expect(l.check("a", 60_000).ok).toBe(true);
  });

  it("does not count blocked requests toward the next window", () => {
    const l = limiter();
    [0, 1, 2, 3, 4, 5].forEach((t) => l.check("a", t));
    expect([60_000, 60_001, 60_002].map((t) => l.check("a", t).ok)).toEqual([true, true, true]);
  });

  it("forgets expired keys so memory stays bounded", () => {
    const l = createRateLimiter({ limit: 1, windowMs: 1000, maxKeys: 2 });
    l.check("a", 0);
    l.check("b", 0);
    l.check("c", 5000);
    expect(l.size()).toBe(1);
  });

  it("refuses new keys instead of growing past maxKeys while all are live", () => {
    const l = createRateLimiter({ limit: 1, windowMs: 1000, maxKeys: 2 });
    l.check("a", 0);
    l.check("b", 0);
    expect(l.check("c", 1)).toEqual({ ok: false, retryAfterSec: 1 });
    expect(l.size()).toBe(2);
  });

  it("reset clears all counts", () => {
    const l = limiter();
    [0, 1, 2].forEach((t) => l.check("a", t));
    l.reset();
    expect(l.check("a", 3).ok).toBe(true);
  });
});

describe("clientKey", () => {
  const req = (headers: Record<string, string>) => new Request("http://localhost/api/qa", { headers });

  it("takes the first address of x-forwarded-for", () => {
    expect(clientKey(req({ "x-forwarded-for": "1.2.3.4, 10.0.0.1" }))).toBe("1.2.3.4");
  });

  it("falls back to x-real-ip", () => {
    expect(clientKey(req({ "x-real-ip": "5.6.7.8" }))).toBe("5.6.7.8");
  });

  it("uses one shared bucket when no address is present", () => {
    expect(clientKey(req({}))).toBe("unknown");
  });
});
