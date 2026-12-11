import { describe, expect, it } from "vitest";
import venueMock from "@/mocks/venue.kspo-dome.json";
import type { Venue } from "@/types/contracts";
import { kstIso, parseDirectionsRequest, routeNotFoundPhrase } from "./directionsRequest";

function validBody() {
  return {
    origin: { label: "Gwanghwamun Square", location: { lat: 37.5726, lng: 126.9769 }, source: "preset" },
    venueId: "kspo-dome",
  };
}

describe("parseDirectionsRequest", () => {
  it("returns the same value for a valid body", () => {
    expect(parseDirectionsRequest(validBody())).toEqual(validBody());
  });

  it("keeps only contract fields", () => {
    const body = { ...validBody(), extra: 1, origin: { ...validBody().origin, junk: true } };
    expect(parseDirectionsRequest(body)).toEqual(validBody());
  });

  it.each(["gps", "search", "preset"])("accepts source %s", (source) => {
    const body = validBody();
    body.origin.source = source;
    expect(parseDirectionsRequest(body)?.origin.source).toBe(source);
  });

  it("accepts gocheok-sky-dome", () => {
    expect(parseDirectionsRequest({ ...validBody(), venueId: "gocheok-sky-dome" })?.venueId).toBe("gocheok-sky-dome");
  });

  it.each<[string, (b: ReturnType<typeof validBody>) => unknown]>([
    ["unknown venue", (b) => ({ ...b, venueId: "jangchung" })],
    ["string lat", (b) => ({ ...b, origin: { ...b.origin, location: { lat: "37.5", lng: 126.9 } } })],
    ["lat out of range", (b) => ({ ...b, origin: { ...b.origin, location: { lat: 91, lng: 126.9 } } })],
    ["lng out of range", (b) => ({ ...b, origin: { ...b.origin, location: { lat: 37.5, lng: -181 } } })],
    ["NaN lng", (b) => ({ ...b, origin: { ...b.origin, location: { lat: 37.5, lng: NaN } } })],
    ["Infinity lat", (b) => ({ ...b, origin: { ...b.origin, location: { lat: Infinity, lng: 126.9 } } })],
    ["unknown source", (b) => ({ ...b, origin: { ...b.origin, source: "map" } })],
    ["non-string label", (b) => ({ ...b, origin: { ...b.origin, label: 3 } })],
    ["missing origin", (b) => ({ venueId: b.venueId })],
    ["missing location", (b) => ({ ...b, origin: { label: "x", source: "gps" } })],
  ])("returns null for %s", (_name, make) => {
    expect(parseDirectionsRequest(make(validBody()))).toBeNull();
  });

  it.each([null, undefined, "text", 1, []])("returns null for body %s", (body) => {
    expect(parseDirectionsRequest(body)).toBeNull();
  });
});

describe("kstIso", () => {
  it("converts UTC to +09:00", () => {
    expect(kstIso(new Date("2026-12-12T06:00:00Z"))).toBe("2026-12-12T15:00:00+09:00");
  });

  it("rolls over to the next KST day without milliseconds", () => {
    expect(kstIso(new Date("2026-12-11T15:30:45.678Z"))).toBe("2026-12-12T00:30:45+09:00");
  });
});

describe("routeNotFoundPhrase", () => {
  it("names the venue in Korean and English", () => {
    const venue = venueMock as Venue;
    expect(routeNotFoundPhrase(venue)).toEqual({
      ko: `${venue.name.ko} 가는 방법을 알려 주세요`,
      en: `Please tell me how to get to ${venue.name.en}.`,
    });
  });
});
