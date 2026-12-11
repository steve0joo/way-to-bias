import { describe, expect, it } from "vitest";
import { compass, fromHere } from "./direction";

describe("compass", () => {
  it("names eight directions", () => {
    expect([0, 44, 46, 90, 180, 225, 270, 337, 359].map(compass)).toEqual(["N", "NE", "NE", "E", "S", "SW", "W", "NW", "N"]);
  });
});

describe("fromHere", () => {
  it("gives rounded distance and direction", () => {
    expect(fromHere({ lat: 37.5, lng: 127 }, { lat: 37.501, lng: 127 })).toBe("About 110 m · N");
    expect(fromHere({ lat: 37.5, lng: 127 }, { lat: 37.5, lng: 127.0001 })).toBe("Within 20 m of the pin");
    expect(fromHere({ lat: 37.5, lng: 127 }, { lat: 37.5, lng: 127.02 })).toBe("About 1.8 km · E");
  });
});
