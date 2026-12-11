import { afterEach, describe, expect, it, vi } from "vitest";
import { serveMock } from "./serveMock";

const req = (q = "") => new Request(`http://localhost/api/x${q}`);

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("serveMock", () => {
  it("returns null when MOCK_MODE is not 1", () => {
    vi.stubEnv("MOCK_MODE", "");
    expect(serveMock(req(), { default: { a: 1 } })).toBeNull();
  });

  it("returns default variant", async () => {
    vi.stubEnv("MOCK_MODE", "1");
    expect(await serveMock(req(), { default: { a: 1 } })!.json()).toEqual({ a: 1 });
  });

  it("returns named variant", async () => {
    vi.stubEnv("MOCK_MODE", "1");
    expect(await serveMock(req("?mock=b"), { default: { a: 1 }, b: { a: 2 } })!.json()).toEqual({ a: 2 });
  });

  it("falls back to default for unknown variant", async () => {
    vi.stubEnv("MOCK_MODE", "1");
    expect(await serveMock(req("?mock=zzz"), { default: { a: 1 } })!.json()).toEqual({ a: 1 });
  });

  it("returns retryable UPSTREAM_ERROR for ?mock=error", async () => {
    vi.stubEnv("MOCK_MODE", "1");
    const r = serveMock(req("?mock=error"), { default: { a: 1 } })!;
    expect(r.status).toBe(502);
    const body = await r.json();
    expect(body.error.code).toBe("UPSTREAM_ERROR");
    expect(body.error.retryable).toBe(true);
  });
});
