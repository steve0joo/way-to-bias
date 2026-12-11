import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LlmError } from "@/lib/llm/claude";
import { XApiError } from "@/lib/x/client";

const { collectAlerts } = vi.hoisted(() => ({ collectAlerts: vi.fn() }));
vi.mock("@/lib/alerts/collectAlerts", async (orig) => ({ ...(await orig<object>()), collectAlerts }));

import { GET } from "./route";

const get = (qs: string) => GET(new Request(`http://localhost/api/alerts?${qs}`));
const ok = "handle=demo_official&since=2026-12-12T10:00:00%2B09:00&venueId=kspo-dome";

afterEach(() => {
  vi.unstubAllEnvs();
  collectAlerts.mockReset();
});

describe("GET /api/alerts with MOCK_MODE", () => {
  beforeEach(() => vi.stubEnv("MOCK_MODE", "1"));
  it("serves the alerts mock", async () => {
    expect((await (await get(ok)).json()).scannedPosts).toBe(7);
  });
});

describe("GET /api/alerts", () => {
  it("collects alerts for the handle since the given time", async () => {
    collectAlerts.mockResolvedValue({ alerts: [], scannedPosts: 2, checkedAt: "c" });
    const res = await get(ok);
    expect(res.status).toBe(200);
    expect(collectAlerts.mock.calls[0][0]).toMatchObject({ handle: "demo_official", since: "2026-12-12T10:00:00+09:00" });
    expect(collectAlerts.mock.calls[0][0].now).toBeInstanceOf(Date);
  });

  it("rejects a missing handle, a bad since or an unknown venue", async () => {
    for (const qs of ["since=2026-12-12T10:00:00Z&venueId=kspo-dome", "handle=a&since=yesterday&venueId=kspo-dome", "handle=a&since=2026-12-12T10:00:00Z&venueId=x"]) {
      expect((await get(qs)).status).toBe(400);
    }
    expect(collectAlerts).not.toHaveBeenCalled();
  });

  it("maps X and model failures to ApiError", async () => {
    collectAlerts.mockRejectedValueOnce(new XApiError("RATE_LIMITED", "429", true, 429));
    expect((await get(ok)).status).toBe(429);
    collectAlerts.mockRejectedValueOnce(new LlmError("UPSTREAM_TIMEOUT", "slow", true));
    expect((await get(ok)).status).toBe(504);
  });
});
