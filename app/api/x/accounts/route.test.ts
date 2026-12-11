import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { XApiError } from "@/lib/x/client";

const { searchAccounts } = vi.hoisted(() => ({ searchAccounts: vi.fn() }));
vi.mock("@/lib/x/searchAccounts", () => ({ searchAccounts }));

import { GET } from "./route";

const get = (qs: string) => GET(new Request(`http://localhost/api/x/accounts?${qs}`));

afterEach(() => {
  vi.unstubAllEnvs();
  searchAccounts.mockReset();
});

describe("GET /api/x/accounts with MOCK_MODE", () => {
  beforeEach(() => vi.stubEnv("MOCK_MODE", "1"));
  it("serves the accounts mock", async () => {
    expect((await (await get("q=NOVA9&venueId=kspo-dome")).json()).candidates).toHaveLength(2);
  });
});

describe("GET /api/x/accounts", () => {
  it("searches with the query and the venue", async () => {
    searchAccounts.mockResolvedValue({ query: "DEMO", candidates: [] });
    const res = await get("q=DEMO&venueId=kspo-dome");
    expect(res.status).toBe(200);
    expect(searchAccounts.mock.calls[0][0]).toMatchObject({ query: "DEMO", handle: undefined });
    expect(searchAccounts.mock.calls[0][0].venue.id).toBe("kspo-dome");
  });

  it("passes a typed handle", async () => {
    searchAccounts.mockResolvedValue({ query: "@d", candidates: [] });
    await get("handle=d&venueId=gocheok-sky-dome");
    expect(searchAccounts.mock.calls[0][0]).toMatchObject({ handle: "d" });
  });

  it("rejects a missing query or an unknown venue", async () => {
    expect((await get("venueId=kspo-dome")).status).toBe(400);
    expect((await get("q=x&venueId=jamsil")).status).toBe(400);
    expect((await get("q=x")).status).toBe(400);
    expect(searchAccounts).not.toHaveBeenCalled();
  });

  it("maps X failures to the search error message", async () => {
    searchAccounts.mockRejectedValue(new XApiError("RATE_LIMITED", "429", true, 429));
    const res = await get("q=x&venueId=kspo-dome");
    expect(res.status).toBe(429);
    expect((await res.json()).error).toMatchObject({ code: "RATE_LIMITED", messageEn: "X search isn't responding right now.", retryable: true });
  });
});
