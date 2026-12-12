import { describe, expect, it } from "vitest";
import routeJson from "@/mocks/route.gwanghwamun-kspo.json";
import busJson from "@/mocks/route.bus.json";
import type { Route, RouteStep } from "@/types/contracts";
import { signCue } from "./signCue";

const steps = (routeJson as Route).steps;
const busSteps = (busJson as Route).steps;
const of = (list: RouteStep[], kind: RouteStep["kind"]) => list.find((step) => step.kind === kind)!;

describe("signCue", () => {
  it("tells the fan to leave through the exit on an exit step", () => {
    expect(signCue(of(steps, "exit"))).toEqual({ actionEn: "Leave through Exit 3", exitKo: "3번 출구" });
  });
  it("tells the fan to enter at the exit while walking to the station", () => {
    expect(signCue(steps[0])).toEqual({ actionEn: "Enter at Exit 2", exitKo: "2번 출구" });
    expect(signCue(of(steps, "station_entrance"))).toEqual({ actionEn: "Enter at Exit 2", exitKo: "2번 출구" });
  });
  it("says nothing about an exit on steps that are not about one", () => {
    expect(signCue(of(steps, "fare_gate"))).toEqual({});
    expect(signCue(of(busSteps, "bus_board"))).toEqual({});
  });
  it("says nothing when the route does not know the exit number", () => {
    expect(signCue({ ...of(steps, "exit"), exitNo: undefined, dataGaps: ["exitNo"] })).toEqual({});
    expect(signCue({ ...of(steps, "exit"), exitNo: "3", dataGaps: ["exitNo"] })).toEqual({});
  });
});
