import { describe, expect, it, vi } from "vitest";
import type { Facility, Venue } from "@/types/contracts";
import { buildVenueMap, pickPin, MAX_PIN_DISTANCE_M } from "./buildVenueMap";

const facility = (o: Partial<Facility>): Facility => ({
  id: "kspo-hanuel-plaza",
  kind: "other",
  name: { ko: "한얼광장", en: "Hanuel Plaza" },
  where: { ko: "체조경기장과 핸드볼경기장 사이", en: "Between the dome and the handball arena" },
  eventSpecific: false,
  source: { label: "KSPO", checkedAt: "2026-12-12" },
  mapQuery: "올림픽공원 한얼광장",
  ...o,
});

const venue = (facilities: Facility[]): Venue =>
  ({ id: "kspo-dome", location: { lat: 37.51923, lng: 127.12747 }, facilities }) as unknown as Venue;

const doc = (name: string, y: number, x: number) => ({ place_name: name, y: String(y), x: String(x), place_url: `http://place.map.kakao.com/${name.length}` });

describe("pickPin", () => {
  it("takes the first place near the venue", () => {
    const raw = { documents: [doc("멀리 있는 곳", 37.6, 127.0), doc("올림픽공원 한얼광장", 37.5178563, 127.1276316)] };
    expect(pickPin(facility({}), venue([]), raw)).toEqual({
      facilityId: "kspo-hanuel-plaza",
      kind: "other",
      name: { ko: "한얼광장", en: "Hanuel Plaza" },
      location: { lat: 37.5178563, lng: 127.1276316 },
      placeName: "올림픽공원 한얼광장",
      placeUrl: "http://place.map.kakao.com/10",
    });
  });

  it("returns null when nothing is within the limit or the reply is malformed", () => {
    expect(MAX_PIN_DISTANCE_M).toBe(1500);
    expect(pickPin(facility({}), venue([]), { documents: [doc("far", 37.6, 127.0)] })).toBeNull();
    expect(pickPin(facility({}), venue([]), { documents: [{ place_name: "x", y: "abc", x: "1" }] })).toBeNull();
    expect(pickPin(facility({}), venue([]), null)).toBeNull();
  });

  it("does not use a place url that is not Kakao's", () => {
    const raw = { documents: [{ ...doc("올림픽공원 한얼광장", 37.5178, 127.1276), place_url: "javascript:alert(1)" }] };
    expect(pickPin(facility({}), venue([]), raw)?.placeUrl).toBeUndefined();
  });
});

describe("buildVenueMap", () => {
  it("searches only facilities with a map query and lists the ones it could not place", async () => {
    const v = venue([
      facility({}),
      facility({ id: "kspo-ticket", mapQuery: undefined }),
      facility({ id: "kspo-broken", mapQuery: "없는 곳" }),
      facility({ id: "kspo-fail", mapQuery: "실패" }),
    ]);
    const search = vi.fn(async (q: string) => {
      if (q === "실패") throw new Error("down");
      if (q === "없는 곳") return { documents: [] };
      return { documents: [doc("올림픽공원 한얼광장", 37.5178, 127.1276)] };
    });
    const map = await buildVenueMap(v, search);
    expect(search).toHaveBeenCalledTimes(3);
    expect(map.venueId).toBe("kspo-dome");
    expect(map.center).toEqual({ lat: 37.51923, lng: 127.12747 });
    expect(map.pins.map((p) => p.facilityId)).toEqual(["kspo-hanuel-plaza"]);
    expect(map.missing).toEqual(["kspo-broken", "kspo-fail"]);
  });
});
