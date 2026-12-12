import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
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

describe("VenueMapCard", () => {
  it("loads the map only when asked and lists the places with distance from the fan", async () => {
    fetchApi.mockResolvedValue(map);
    useGeolocation.mockReturnValue({ fix: { position: { lat: 37.5186, lng: 127.1175 }, accuracyM: 10 }, error: null });
    render(<VenueMapCard venueId="kspo-dome" />);
    expect(fetchApi).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Show venue map" }));
    expect(fetchApi).toHaveBeenCalledWith("/api/venue-map?venueId=kspo-dome");
    expect(await screen.findByRole("button", { name: /Hanuel Plaza/ })).toBeTruthy();
    expect(screen.getByText(/About 90 m · W/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Open in Kakao Map" }).getAttribute("href")).toBe("http://place.map.kakao.com/18617973");
  });

  it("focuses the pin a citation asked for and draws a line from the fan", async () => {
    fetchApi.mockResolvedValue(map);
    useGeolocation.mockReturnValue({ fix: { position: { lat: 37.5186, lng: 127.1175 }, accuracyM: 10 }, error: null });
    render(<VenueMapCard venueId="kspo-dome" focus={{ facilityId: "kspo-locker-peace-plaza", at: 1 }} />);
    await screen.findByRole("button", { name: /Lockers/ });
    const props = KakaoMap.mock.calls.at(-1)?.[0] as { currentAnchor: number; segments: { path: unknown[] }[] };
    expect(props.currentAnchor).toBe(1);
    expect(props.segments[0].path).toEqual([{ lat: 37.5186, lng: 127.1175 }, { lat: 37.5186, lng: 127.11644 }]);
    expect(screen.getByRole("button", { name: /Lockers/ }).getAttribute("aria-pressed")).toBe("true");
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
    fireEvent.click(screen.getByRole("button", { name: "Show venue map" }));
    fireEvent.click(await screen.findByRole("button", { name: "Retry" }));
    expect(await screen.findByRole("button", { name: /Hanuel Plaza/ })).toBeTruthy();
  });

  it("links the venue's official maps even before the map is opened", () => {
    useGeolocation.mockReturnValue({ fix: null, error: null });
    render(<VenueMapCard venueId="kspo-dome" />);
    const link = screen.getByRole("link", { name: "Olympic Park map (official)" });
    expect(link.getAttribute("href")).toBe("https://www.ksponco.or.kr/olympicpark/map?mid=a20102000000");
    expect(screen.getByRole("link", { name: "KSPO DOME facility guide (official)" })).toBeTruthy();
  });
});
