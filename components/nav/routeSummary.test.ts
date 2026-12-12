import { describe, expect, it } from "vitest";
import routeJson from "@/mocks/route.gwanghwamun-kspo.json";
import transferJson from "@/mocks/route.transfer.json";
import busJson from "@/mocks/route.bus.json";
import walkJson from "@/mocks/route.walk.json";
import type { Route } from "@/types/contracts";
import { fareLabel, routeLegs, routeTimeline, shortVenueName, transfersLabel } from "./routeSummary";

const subway = routeJson as Route;
const transfer = transferJson as Route;
const bus = busJson as Route;
const walk = walkJson as Route;

describe("fareLabel", () => {
  it("shows one amount when min and max are the same", () => {
    expect(fareLabel({ min: 1750, max: 1750 })).toBe("₩1,750");
  });
  it("shows a range when they differ", () => {
    expect(fareLabel({ min: 1500, max: 1750 })).toBe("₩1,500–1,750");
  });
  it("is null when the route has no fare", () => {
    expect(fareLabel(undefined)).toBeNull();
  });
});

describe("transfersLabel", () => {
  it("counts transfers in words", () => {
    expect([0, 1, 2].map(transfersLabel)).toEqual(["0 transfers", "1 transfer", "2 transfers"]);
  });
});

describe("shortVenueName", () => {
  it("drops the part in brackets", () => {
    expect(shortVenueName("KSPO DOME (Olympic Gymnastics Arena)")).toBe("KSPO DOME");
    expect(shortVenueName("Gocheok Sky Dome")).toBe("Gocheok Sky Dome");
  });
});

describe("routeLegs", () => {
  it("gives walk, Line 5, walk for the direct subway route", () => {
    expect(routeLegs(subway).map((leg) => (leg.kind === "subway" ? leg.line.id : leg.kind))).toEqual(["walk", "5", "walk"]);
  });
  it("puts a walk between the two lines of the transfer route", () => {
    expect(routeLegs(transfer).map((leg) => (leg.kind === "subway" ? leg.line.id : leg.kind))).toEqual(["walk", "6", "walk", "5", "walk"]);
  });
  it("names both buses of the bus route", () => {
    expect(routeLegs(bus)).toEqual([{ kind: "walk" }, { kind: "bus", names: ["301", "3412"] }, { kind: "walk" }]);
  });
  it("is a single walk for the walk-only route", () => {
    expect(routeLegs(walk)).toEqual([{ kind: "walk" }]);
  });
});

describe("routeTimeline", () => {
  it("lists the start, the train, the exit and the venue for the direct subway route", () => {
    const nodes = routeTimeline(subway, "KSPO DOME");
    expect(nodes.map((node) => node.title)).toEqual([subway.origin.label, "For Macheon", "Olympic Park, Exit 3", "KSPO DOME"]);
    expect(nodes[0].sub).toBe("Walk about 200 m to Exit 2");
    expect(nodes[1]).toMatchObject({ kind: "line", titleKo: "마천행", sub: "17 stops to Olympic Park" });
    expect(nodes[2].sub).toBe("Walk about 650 m");
    expect(nodes[3]).toMatchObject({ kind: "end" });
    expect(nodes[3].sub).toBeUndefined();
  });
  it("adds a transfer node with its walk between the two trains", () => {
    const nodes = routeTimeline(transfer, "KSPO DOME");
    const kinds = nodes.map((node) => node.kind);
    expect(kinds).toEqual(["place", "line", "place", "line", "place", "end"]);
    expect(nodes[2].title).toMatch(/^Transfer/);
    expect(nodes[2].sub).toBe("Walk about 80 m");
  });
  it("names the buses and the stop to get off at for the bus route", () => {
    const nodes = routeTimeline(bus, "KSPO DOME");
    expect(nodes.map((node) => node.kind)).toEqual(["place", "bus", "place", "end"]);
    expect(nodes[1].title).toBe("Bus 301 or 3412");
    expect(nodes[1].sub).toMatch(/^24 stops/);
  });
  it("leaves out a walk distance the route does not have", () => {
    const noMeters: Route = { ...subway, steps: subway.steps.map((step) => ({ ...step, walkMeters: undefined, walkMinutes: undefined })) };
    expect(routeTimeline(noMeters, "KSPO DOME")[0].sub).toBe("Walk to Exit 2");
  });
});
