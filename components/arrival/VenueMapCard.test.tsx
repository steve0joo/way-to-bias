import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import mapMock from "@/mocks/venue-map.json";
import type { VenueMapResult } from "@/types/contracts";

const { fetchApi, useGeolocation, KakaoMap } = vi.hoisted(() => ({
  fetchApi: vi.fn(),
  useGeolocation: vi.fn(),
  KakaoMap: vi.fn((props: unknown) => (props ? null : null)),
}));
vi.mock("@/lib/http/fetchApi", async (orig) => ({ ...(await orig<object>()), fetchApi }));
vi.mock("@/lib/geo/position", async (orig) => ({ ...(await orig<object>()), useGeolocation }));
vi.mock("@/components/map/KakaoMap", () => ({ KakaoMap }));

import { VenueMapCard } from "./VenueMapCard";

const map: VenueMapResult = {
  ...(mapMock as VenueMapResult),
  pins: [
    ...(mapMock as VenueMapResult).pins,
    {
      facilityId: "kspo-locker-peace-plaza",
      kind: "locker",
      name: { ko: "물품보관함", en: "Lockers" },
      location: { lat: 37.5186, lng: 127.11644 },
      placeName: "서울올림픽공원 평화의광장",
      placeUrl: "http://place.map.kakao.com/18617973",
    },
  ],
};

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const here = { fix: { position: { lat: 37.5186, lng: 127.1175 }, accuracyM: 10 }, error: null };

function lastMapProps() {
  return KakaoMap.mock.calls.at(-1)?.[0] as { currentAnchor: number; centerOn?: string; anchorLabels?: string[]; segments: { path: unknown[] }[] };
}

describe("VenueMapCard", () => {
  it("loads the map as soon as the sheet shows it and numbers each place like its pin", async () => {
    fetchApi.mockResolvedValue(map);
    useGeolocation.mockReturnValue(here);
    render(<VenueMapCard venueId="kspo-dome" />);
    expect(fetchApi).toHaveBeenCalledWith("/api/venue-map?venueId=kspo-dome");
    expect(screen.queryByRole("button", { name: "Show venue map" })).toBeNull();
    const places = await screen.findByRole("group", { name: "Places" });
    const choices = within(places).getAllByRole("button", { pressed: false });
    expect(choices.map((c) => c.querySelector("[data-slot=item-media]")?.textContent)).toEqual(["1", "2"]);
    expect(lastMapProps().anchorLabels).toEqual(["1", "2"]);
    expect(screen.getByText(/About 90 m · W/)).toBeTruthy();
  });

  it("before a choice, says to pick a place and marks no pin", async () => {
    fetchApi.mockResolvedValue(map);
    useGeolocation.mockReturnValue(here);
    render(<VenueMapCard venueId="kspo-dome" />);
    await screen.findByRole("group", { name: "Places" });
    expect(screen.getByRole("status").textContent).toBe("Pick a place below to show it on the map.");
    expect(screen.queryAllByRole("button", { pressed: true })).toHaveLength(0);
    expect(lastMapProps().currentAnchor).toBe(-1);
    expect(lastMapProps().segments).toEqual([]);
  });

  it("after a choice, marks the place, names it above the map, centers on its pin and draws a line from the fan", async () => {
    fetchApi.mockResolvedValue(map);
    useGeolocation.mockReturnValue(here);
    render(<VenueMapCard venueId="kspo-dome" />);
    fireEvent.click(await screen.findByRole("button", { name: /Lockers/ }));
    const chosen = screen.getByRole("button", { name: /Lockers/ });
    expect(chosen.getAttribute("aria-pressed")).toBe("true");
    expect(chosen.closest("[data-slot=item]")?.getAttribute("data-state")).toBe("selected");
    expect(within(chosen).getByText("On map")).toBeTruthy();
    expect(screen.getByRole("status").textContent).toMatch(/^2\s*Lockers/);
    expect(lastMapProps().currentAnchor).toBe(1);
    expect(lastMapProps().centerOn).toBe("anchor");
    expect(lastMapProps().segments[0].path).toEqual([{ lat: 37.5186, lng: 127.1175 }, { lat: 37.5186, lng: 127.11644 }]);
  });

  it("clears the choice", async () => {
    fetchApi.mockResolvedValue(map);
    useGeolocation.mockReturnValue(here);
    render(<VenueMapCard venueId="kspo-dome" />);
    fireEvent.click(await screen.findByRole("button", { name: /Lockers/ }));
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(screen.queryAllByRole("button", { pressed: true })).toHaveLength(0);
    expect(lastMapProps().currentAnchor).toBe(-1);
  });

  it("keeps the Kakao Map link out of the choice button", async () => {
    fetchApi.mockResolvedValue(map);
    useGeolocation.mockReturnValue(here);
    render(<VenueMapCard venueId="kspo-dome" />);
    const link = await screen.findByRole("link", { name: /Open in Kakao Map/ });
    expect(link.getAttribute("href")).toBe("http://place.map.kakao.com/18617973");
    expect(link.closest("button")).toBeNull();
  });

  it("focuses the pin a citation asked for", async () => {
    fetchApi.mockResolvedValue(map);
    useGeolocation.mockReturnValue(here);
    render(<VenueMapCard venueId="kspo-dome" focus={{ facilityId: "kspo-locker-peace-plaza", at: 1 }} />);
    await screen.findByRole("button", { name: /Lockers/ });
    expect(screen.getByRole("button", { name: /Lockers/ }).getAttribute("aria-pressed")).toBe("true");
    expect(lastMapProps().currentAnchor).toBe(1);
  });

  it("says when a place is not on the map and when location is off", async () => {
    fetchApi.mockResolvedValue(map);
    useGeolocation.mockReturnValue({ fix: null, error: "denied" });
    render(<VenueMapCard venueId="kspo-dome" focus={{ facilityId: "kspo-ticket-mobile-only", at: 1 }} />);
    expect(await screen.findByText("That place isn't on the map. Use the directions in the answer.")).toBeTruthy();
    expect(screen.getByText("Turn on location to see how far each place is.")).toBeTruthy();
  });

  it("shows Retry when the map fails", async () => {
    fetchApi.mockRejectedValueOnce(new Error("down")).mockResolvedValueOnce(map);
    useGeolocation.mockReturnValue({ fix: null, error: null });
    render(<VenueMapCard venueId="kspo-dome" />);
    fireEvent.click(await screen.findByRole("button", { name: "Retry" }));
    expect(await screen.findByRole("button", { name: /Hanuel Plaza/ })).toBeTruthy();
  });

  it("puts the official maps in their own section after the places", async () => {
    fetchApi.mockResolvedValue(map);
    useGeolocation.mockReturnValue({ fix: null, error: null });
    render(<VenueMapCard venueId="kspo-dome" />);
    const places = await screen.findByRole("group", { name: "Places" });
    const official = screen.getByRole("region", { name: "Official maps" });
    expect(Boolean(places.compareDocumentPosition(official) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
    const link = within(official).getByRole("link", { name: /Olympic Park map \(official\)/ });
    expect(link.getAttribute("href")).toBe("https://www.ksponco.or.kr/olympicpark/map?mid=a20102000000");
    expect(within(official).getByRole("link", { name: /KSPO DOME facility guide \(official\)/ })).toBeTruthy();
  });
});
