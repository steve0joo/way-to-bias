import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getVenue } from "@/lib/venues";
import { POST } from "./route";

beforeEach(() => {
  vi.stubEnv("MOCK_MODE", "1");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it("serves the route mock", async () => {
  const body = await (await POST(new Request("http://localhost/api/directions", { method: "POST" }))).json();
  expect(body.steps.length).toBe(10);
  expect(body.provider.name).toBe("mock");
});

function fixture(name: string): unknown {
  return JSON.parse(readFileSync(join(process.cwd(), "tests/fixtures/kakao", `${name}.json`), "utf8"));
}

const ORIGIN = { label: "Gwanghwamun Square", location: { lat: 37.5726, lng: 126.9769 }, source: "preset" };

function validBody() {
  return { origin: ORIGIN, venueId: "kspo-dome" };
}

function directionsRequest(body: unknown): Request {
  return new Request("http://localhost/api/directions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

type Reply = { status?: number; body: unknown };

function json({ status = 200, body }: Reply): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

function kakaoFetch(o: { transitKo?: Reply; transitEn?: Reply } = {}) {
  return vi.fn(async (input: string | URL | Request) => {
    const url = new URL(String(input));
    if (url.pathname === "/v2/routing/publictraffic") {
      return url.searchParams.get("lang") === "en"
        ? json(o.transitEn ?? { body: fixture("transit.gwanghwamun-kspo") })
        : json(o.transitKo ?? { body: fixture("transit.gwanghwamun-kspo") });
    }
    if (url.pathname === "/v2/routing/walk") {
      const fromOrigin = url.searchParams.get("start_y") === String(ORIGIN.location.lat);
      return json({ body: fixture(fromOrigin ? "walk.origin.gwanghwamun-kspo" : "walk.arrival.gwanghwamun-kspo") });
    }
    throw new Error(`unexpected ${url}`);
  });
}

function calls(fetchMock: ReturnType<typeof kakaoFetch>) {
  return fetchMock.mock.calls.map(([input, init]) => ({
    url: new URL(String(input)),
    auth: new Headers(init?.headers).get("Authorization"),
  }));
}

describe("MOCK_MODE", () => {
  it("returns the mock without calling Kakao", async () => {
    const fetchMock = kakaoFetch();
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("KAKAO_REST_KEY", "test-key");
    const res = await POST(directionsRequest(validBody()));
    expect(res.status).toBe(200);
    expect((await res.json()).provider.name).toBe("mock");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("real directions", () => {
  beforeEach(() => {
    vi.stubEnv("MOCK_MODE", "");
    vi.stubEnv("KAKAO_REST_KEY", "test-key");
  });

  it("builds a Kakao route from Gwanghwamun to KSPO DOME", async () => {
    const fetchMock = kakaoFetch();
    vi.stubGlobal("fetch", fetchMock);

    const res = await POST(directionsRequest(validBody()));
    expect(res.status).toBe(200);
    const route = await res.json();

    expect(route.provider.name).toBe("kakao");
    expect(route.venueId).toBe("kspo-dome");
    expect(route.steps).toHaveLength(10);
    const board = route.steps.find((s: { kind: string }) => s.kind === "board");
    expect(board.signCheck.follow.map((t: { ko: string }) => t.ko)).toContain("마천");
    const exit = route.steps.find((s: { kind: string }) => s.kind === "exit");
    expect(exit.exitNo).toBe(getVenue("kspo-dome")!.access[0].exitNo);

    const made = calls(fetchMock);
    const transit = made.filter((c) => c.url.pathname === "/v2/routing/publictraffic");
    const walk = made.filter((c) => c.url.pathname === "/v2/routing/walk");
    expect(transit).toHaveLength(2);
    expect(transit.filter((c) => c.url.searchParams.get("lang") === "en")).toHaveLength(1);
    expect(walk).toHaveLength(2);
    expect(made.every((c) => c.auth === "KakaoAK test-key")).toBe(true);
  });

  it("stamps createdAt with the current KST time", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-12T06:00:00Z"));
    vi.stubGlobal("fetch", kakaoFetch());

    const route = await (await POST(directionsRequest(validBody()))).json();
    expect(route.createdAt).toBe("2026-12-12T15:00:00+09:00");
  });

  it("maps Kakao quota errors to RATE_LIMITED with a staff phrase", async () => {
    vi.stubGlobal("fetch", kakaoFetch({ transitKo: { status: 400, body: { code: -10, msg: "test-key quota" } } }));

    const res = await POST(directionsRequest(validBody()));
    expect(res.status).toBe(429);
    const text = await res.text();
    expect(text).not.toContain("test-key");
    const { error } = JSON.parse(text);
    expect(error.code).toBe("RATE_LIMITED");
    expect(error.staffPhrase.ko).toContain(getVenue("kspo-dome")!.name.ko);
  });

  it("maps a 5 second Kakao timeout to UPSTREAM_TIMEOUT", async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      "fetch",
      vi.fn(
        (_input: unknown, init?: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener("abort", () => reject(new Error("aborted")));
          }),
      ),
    );

    const pending = POST(directionsRequest(validBody()));
    await vi.advanceTimersByTimeAsync(5000);
    const res = await pending;
    expect(res.status).toBe(504);
    const text = await res.text();
    expect(text).not.toContain("test-key");
    expect(JSON.parse(text).error).toMatchObject({ code: "UPSTREAM_TIMEOUT", retryable: true });
  });

  it("returns NOT_FOUND with a staff phrase when Kakao has no route", async () => {
    vi.stubGlobal(
      "fetch",
      kakaoFetch({ transitKo: { body: { status: "NO_RESULTS" } }, transitEn: { body: { status: "NO_RESULTS" } } }),
    );

    const res = await POST(directionsRequest(validBody()));
    expect(res.status).toBe(404);
    const text = await res.text();
    expect(text).not.toContain("test-key");
    const { error } = JSON.parse(text);
    expect(error.code).toBe("NOT_FOUND");
    expect(error.messageEn).toBe("No route from here. Try another start.");
    expect(error.staffPhrase.ko).toContain(getVenue("kspo-dome")!.name.ko);
  });

  it.each([
    ["invalid JSON", "{not json"],
    ["an unknown venue", { origin: ORIGIN, venueId: "jangchung" }],
    ["a missing origin", { venueId: "kspo-dome" }],
  ])("rejects %s with BAD_INPUT without calling Kakao", async (_name, body) => {
    const fetchMock = kakaoFetch();
    vi.stubGlobal("fetch", fetchMock);

    const res = await POST(directionsRequest(body));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatchObject({ code: "BAD_INPUT", messageEn: "Pick a start point and a venue." });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns INTERNAL without naming the env var when the Kakao key is missing", async () => {
    vi.stubEnv("KAKAO_REST_KEY", "");
    const fetchMock = kakaoFetch();
    vi.stubGlobal("fetch", fetchMock);

    const res = await POST(directionsRequest(validBody()));
    expect(res.status).toBe(500);
    const text = await res.text();
    expect(text).not.toContain("KAKAO_REST_KEY");
    expect(JSON.parse(text).error.code).toBe("INTERNAL");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
