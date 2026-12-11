import type { ParsedBus, ParsedSegment, ParsedTransitRoute } from "./parseKakao";

const NIGHT_BUS_NAME = /\(심야\)$/;
const NIGHT_START_HOUR = 23;
const NIGHT_END_HOUR = 6;

function isNightBusHours(nowKst: string): boolean {
  const hour = Number(nowKst.slice(11, 13));
  return hour >= NIGHT_START_HOUR || hour < NIGHT_END_HOUR;
}

function dayBusesOnly(segment: ParsedSegment): ParsedSegment | null {
  if (segment.kind !== "bus") return segment;
  const buses: ParsedBus["buses"] = segment.buses.filter((bus) => !NIGHT_BUS_NAME.test(bus.name));
  if (buses.length === segment.buses.length) return segment;
  return buses.length === 0 ? null : { ...segment, buses };
}

export function withoutNightBuses(
  routes: ParsedTransitRoute[] | null,
  nowKst: string,
): ParsedTransitRoute[] | null {
  if (!routes || isNightBusHours(nowKst)) return routes;
  return routes.flatMap((route) => {
    const segments = route.segments.map(dayBusesOnly);
    if (segments.some((s) => s === null)) return [];
    return [{ ...route, segments: segments as ParsedSegment[] }];
  });
}
