import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import routeJson from "@/mocks/route.gwanghwamun-kspo.json";
import placesJson from "@/mocks/places.json";
import type { ApiError, Origin, PlaceSearchResult } from "@/types/contracts";
import { getCurrentFix } from "@/lib/geo/position";
import { OriginScreen } from "./OriginScreen";

vi.mock("@/lib/geo/position", () => ({ getCurrentFix: vi.fn() }));

type Handler = (url: string, init: RequestInit) => Response | Promise<Response>;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

const noRoute: ApiError = {
  error: {
    code: "NOT_FOUND",
    messageEn: "No subway route from here. Try another start.",
    staffPhrase: { ko: "공연장까지 가는 지하철 길을 알려 주세요.", en: "Please tell me the subway way to the venue." },
    retryable: false,
  },
};

const placesFailed: ApiError = {
  error: { code: "UPSTREAM_TIMEOUT", messageEn: "Place search timed out. Try again.", retryable: true },
};

let fetchMock: ReturnType<typeof vi.fn<Handler>>;

function stubFetch(handler: Handler) {
  fetchMock = vi.fn<Handler>(handler);
  vi.stubGlobal("fetch", fetchMock);
}

function callsTo(path: string) {
  return fetchMock.mock.calls.filter(([url]) => url.startsWith(path));
}

function postedBody(index = 0) {
  const [, init] = callsTo("/api/directions")[index];
  expect(init.method).toBe("POST");
  return JSON.parse(init.body as string);
}

function defaultHandler(url: string): Response {
  if (url.startsWith("/api/places")) return jsonResponse(placesJson);
  if (url.startsWith("/api/directions")) return jsonResponse(routeJson);
  throw new Error(`unexpected ${url}`);
}

function renderScreen(onBack = vi.fn()) {
  const onRoute = vi.fn();
  render(<OriginScreen venueId="kspo-dome" onRoute={onRoute} onBack={onBack} />);
  return onRoute;
}

function search(query: string) {
  fireEvent.change(screen.getByLabelText("Search a place"), { target: { value: query } });
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
}

beforeEach(() => {
  stubFetch(defaultHandler);
  vi.mocked(getCurrentFix).mockReset();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("OriginScreen", () => {
  it("goes back to the previous screen with Back", () => {
    const onBack = vi.fn();
    renderScreen(onBack);
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(onBack).toHaveBeenCalledExactlyOnceWith();
  });

  it("names the venue the route goes to above the question", () => {
    renderScreen();
    const band = screen.getByText("To").closest("[data-tone]");
    expect(band?.getAttribute("data-tone")).toBe("lime");
    expect(band?.textContent).toContain("KSPO DOME");
    expect(screen.getByRole("heading", { level: 1, name: "Where are you starting?" })).toBeTruthy();
  });

  it("leaves the From stop open until a start is picked", () => {
    renderScreen();
    const band = screen.getByText("From").closest("[data-tone]");
    expect(band?.textContent).toContain("Choose a start");
  });

  it("puts the picked preset in the From stop and marks its chip while the route loads", async () => {
    stubFetch(() => new Promise<Response>(() => {}));
    renderScreen();
    fireEvent.click(screen.getByRole("button", { name: "Hongdae" }));

    expect(await screen.findByText("Finding a subway route…")).toBeTruthy();
    const band = screen.getByText("From").closest("[data-tone]");
    expect(band?.textContent).toContain("Hongdae");
    expect(band?.textContent).not.toContain("Choose a start");
    expect(screen.getByRole("button", { name: "Hongdae" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("button", { name: "Gangnam" }).getAttribute("aria-pressed")).toBe("false");
  });

  it("shows the loading chip as busy and lets go of it when the route fails", async () => {
    let resolve: (r: Response) => void = () => {};
    stubFetch(() => new Promise<Response>((r) => (resolve = r)));
    renderScreen();
    fireEvent.click(screen.getByRole("button", { name: "Gangnam" }));

    const chip = await screen.findByRole("button", { name: "Gangnam", busy: true });
    expect(chip.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("button", { name: "Hongdae" }).getAttribute("aria-busy")).toBe("false");

    resolve(jsonResponse(noRoute, 404));
    await screen.findByRole("alert");
    expect(screen.getByRole("button", { name: "Gangnam" }).getAttribute("aria-busy")).toBe("false");
  });

  it("shows the five preset chips in PRD order", () => {
    renderScreen();
    const presets = within(screen.getByRole("group", { name: "Popular starts" })).getAllByRole("button");
    expect(presets.map((b) => b.textContent)).toEqual([
      "Myeongdong",
      "Hongdae",
      "Gangnam",
      "Seoul Station",
      "Gwanghwamun",
    ]);
  });

  it("posts the Gwanghwamun preset with its fixed location and hands back the route", async () => {
    const onRoute = renderScreen();
    fireEvent.click(screen.getByRole("button", { name: "Gwanghwamun" }));

    const origin: Origin = { label: "Gwanghwamun", location: { lat: 37.5726, lng: 126.9769 }, source: "preset" };
    await waitFor(() => expect(onRoute).toHaveBeenCalledExactlyOnceWith(origin, routeJson));
    expect(postedBody()).toEqual({ origin, venueId: "kspo-dome" });
    expect(callsTo("/api/places")).toHaveLength(0);
  });

  it("shows a waiting line while the route is on its way", async () => {
    let resolve: (r: Response) => void = () => {};
    stubFetch(() => new Promise<Response>((r) => (resolve = r)));
    const onRoute = renderScreen();
    fireEvent.click(screen.getByRole("button", { name: "Hongdae" }));

    expect(await screen.findByText("Finding a subway route…")).toBeTruthy();
    resolve(jsonResponse(routeJson));
    await waitFor(() => expect(onRoute).toHaveBeenCalledOnce());
  });

  it("searches a place and posts the chosen result as a search origin", async () => {
    const onRoute = renderScreen();
    search("Gwanghwamun");

    const result = await screen.findByRole("button", { name: /Gwanghwamun Square/ });
    expect(callsTo("/api/places").map(([url]) => url)).toEqual(["/api/places?q=Gwanghwamun"]);
    expect(within(result).getByText("광화문광장").getAttribute("lang")).toBe("ko");

    fireEvent.click(result);
    const origin: Origin = { label: "Gwanghwamun Square", location: { lat: 37.5726, lng: 126.9769 }, source: "search" };
    await waitFor(() => expect(onRoute).toHaveBeenCalledExactlyOnceWith(origin, routeJson));
    expect(postedBody()).toEqual({ origin, venueId: "kspo-dome" });
  });

  it("calls the place search only on submit, once per submit, including Enter", async () => {
    renderScreen();
    const input = screen.getByLabelText("Search a place");
    fireEvent.change(input, { target: { value: "Gwang" } });
    fireEvent.change(input, { target: { value: "Gwanghwamun" } });
    expect(callsTo("/api/places")).toHaveLength(0);

    fireEvent.submit(input.closest("form")!);
    await screen.findByRole("button", { name: /Gwanghwamun Square/ });
    expect(callsTo("/api/places")).toHaveLength(1);
  });

  it("shows ErrorState when the place search fails and retries the same query", async () => {
    stubFetch(() => jsonResponse(placesFailed, 504));
    renderScreen();
    search("Seoul Forest");

    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText("Place search timed out. Try again.")).toBeTruthy();

    fetchMock.mockImplementation(defaultHandler);
    fireEvent.change(screen.getByLabelText("Search a place"), { target: { value: "something else" } });
    fireEvent.click(within(alert).getByRole("button", { name: "Retry" }));
    await screen.findByRole("button", { name: /Gwanghwamun Square/ });
    expect(callsTo("/api/places").map(([url]) => url)).toEqual([
      "/api/places?q=Seoul+Forest",
      "/api/places?q=Seoul+Forest",
    ]);
  });

  it("says so when the search finds nothing", async () => {
    const empty: PlaceSearchResult = { query: "zzz", places: [] };
    stubFetch(() => jsonResponse(empty));
    renderScreen();
    search("zzz");
    expect(await screen.findByText("No places found. Try another name.")).toBeTruthy();
  });

  it("wraps a long place name instead of cutting it", async () => {
    const long: PlaceSearchResult = {
      query: "olympic",
      places: [
        {
          id: "kakao-2",
          label: "Olympic Park (Korea National Sport University) Station Exit 3",
          labelKo: "올림픽공원(한국체대)역 3번출구",
          location: { lat: 37.5162, lng: 127.1309 },
        },
      ],
    };
    stubFetch(() => jsonResponse(long));
    renderScreen();
    search("olympic");
    const name = await screen.findByText("Olympic Park (Korea National Sport University) Station Exit 3");
    expect(name.className).not.toContain("truncate");
    expect(screen.getByText("올림픽공원(한국체대)역 3번출구").className).not.toContain("truncate");
  });

  it("shows the name once when the Korean name is the same as the label", async () => {
    const sameName: PlaceSearchResult = {
      query: "광화문",
      places: [{ id: "kakao-1", label: "광화문광장", labelKo: "광화문광장", location: { lat: 37.5726, lng: 126.9769 } }],
    };
    stubFetch(() => jsonResponse(sameName));
    renderScreen();
    search("광화문");
    const result = await screen.findByRole("button", { name: "광화문광장" });
    expect(within(result).getAllByText("광화문광장")).toHaveLength(1);
  });

  it("shows the no-route message, staff phrase and a Retry that posts the same origin again", async () => {
    stubFetch(() => jsonResponse(noRoute, 404));
    const onRoute = renderScreen();
    fireEvent.click(screen.getByRole("button", { name: "Gangnam" }));

    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText("No subway route from here. Try another start.")).toBeTruthy();
    expect(within(alert).getByText(noRoute.error.staffPhrase!.ko)).toBeTruthy();

    fetchMock.mockImplementation(defaultHandler);
    fireEvent.click(within(alert).getByRole("button", { name: "Retry" }));
    const origin: Origin = { label: "Gangnam", location: { lat: 37.4979, lng: 127.0276 }, source: "preset" };
    await waitFor(() => expect(onRoute).toHaveBeenCalledExactlyOnceWith(origin, routeJson));
    expect(postedBody(0)).toEqual({ origin, venueId: "kspo-dome" });
    expect(postedBody(1)).toEqual({ origin, venueId: "kspo-dome" });
  });

  it("says location is off when it is denied and still lets the fan search a start", async () => {
    vi.mocked(getCurrentFix).mockRejectedValue(new Error("denied"));
    const onRoute = renderScreen();
    fireEvent.click(screen.getByRole("button", { name: "Use my location" }));

    expect(await screen.findByText("Location is off. Search a place instead.")).toBeTruthy();
    expect(callsTo("/api/directions")).toHaveLength(0);

    search("Gwanghwamun");
    fireEvent.click(await screen.findByRole("button", { name: /Gwanghwamun Square/ }));
    await waitFor(() => expect(onRoute).toHaveBeenCalledOnce());
    expect(postedBody().origin.source).toBe("search");
  });

  it("says location is off when the browser has no location", async () => {
    vi.mocked(getCurrentFix).mockRejectedValue(new Error("unavailable"));
    renderScreen();
    fireEvent.click(screen.getByRole("button", { name: "Use my location" }));
    expect(await screen.findByText("Location is off. Search a place instead.")).toBeTruthy();
  });

  it("posts the current position as a gps origin labelled My location", async () => {
    vi.mocked(getCurrentFix).mockResolvedValue({ position: { lat: 37.51, lng: 127.1 }, accuracyM: 12 });
    const onRoute = renderScreen();
    fireEvent.click(screen.getByRole("button", { name: "Use my location" }));

    const origin: Origin = { label: "My location", location: { lat: 37.51, lng: 127.1 }, source: "gps" };
    await waitFor(() => expect(onRoute).toHaveBeenCalledExactlyOnceWith(origin, routeJson));
    expect(postedBody()).toEqual({ origin, venueId: "kspo-dome" });
  });
});
