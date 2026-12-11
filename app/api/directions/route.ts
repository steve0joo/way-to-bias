import { fetchTransit, fetchWalk } from "@/lib/directions/client";
import { kstIso, parseDirectionsRequest, routeNotFoundPhrase } from "@/lib/directions/directionsRequest";
import { getRoute, RouteNotFoundError, type RouteDeps } from "@/lib/directions/getRoute";
import { upstreamApiError } from "@/lib/directions/upstreamError";
import { fetchArrivals, fetchStationList, fetchTimetable } from "@/lib/lines/client";
import { createTargetResolver, type SeoulDeps, type TargetResolver } from "@/lib/lines/resolveTargets";
import { apiErrorResponse } from "@/lib/http/apiError";
import { serveMock } from "@/lib/mock/serveMock";
import { getVenue } from "@/lib/venues";
import routeBus from "@/mocks/route.bus.json";
import routeCriteria from "@/mocks/route.criteria.json";
import route from "@/mocks/route.gwanghwamun-kspo.json";
import routeTransfer from "@/mocks/route.transfer.json";
import routeWalk from "@/mocks/route.walk.json";

let targetResolver: TargetResolver | null = null;

function seoulDeps(): SeoulDeps | null {
  const key = process.env.SEOUL_OPENDATA_KEY;
  const realtimeKey = process.env.SEOUL_SUBWAY_REALTIME_KEY;
  if (!key && !realtimeKey) return null;
  return {
    ...(key && {
      fetchStationList: () => fetchStationList({ key, fetch }),
      fetchTimetable: (stationCd, weekTag, inoutTag) => fetchTimetable(stationCd, weekTag, inoutTag, { key, fetch }),
    }),
    ...(realtimeKey && {
      fetchArrivals: (stationName: string) => fetchArrivals(stationName, { key: realtimeKey, fetch }),
    }),
  };
}

function sharedTargetResolver(): TargetResolver {
  targetResolver ??= createTargetResolver(seoulDeps());
  return targetResolver;
}

export async function POST(req: Request) {
  return serveMock(req, { default: route, bus: routeBus, walk: routeWalk, transfer: routeTransfer, criteria: routeCriteria }) ?? findRoute(req);
}

async function findRoute(req: Request): Promise<Response> {
  const request = parseDirectionsRequest(await req.json().catch(() => null));
  if (!request) return apiErrorResponse("BAD_INPUT", "Pick a start point and a venue.");

  const venue = getVenue(request.venueId);
  if (!venue) return apiErrorResponse("NOT_FOUND", "This venue isn't supported yet.");

  const restKey = process.env.KAKAO_REST_KEY;
  if (!restKey) return apiErrorResponse("INTERNAL", "Route search isn't set up on the server.");

  const options = { restKey, fetch };
  const deps: RouteDeps = {
    fetchTransit: (from, to, lang) => fetchTransit(from, to, { ...options, lang }),
    fetchWalk: (from, to) => fetchWalk(from, to, options),
    resolveTargets: sharedTargetResolver(),
  };

  try {
    return Response.json(await getRoute({ origin: request.origin, venue, now: kstIso(new Date()) }, deps));
  } catch (err) {
    if (err instanceof RouteNotFoundError) {
      return apiErrorResponse("NOT_FOUND", "No route from here. Try another start.", {
        staffPhrase: routeNotFoundPhrase(venue),
      });
    }
    return upstreamApiError(err, routeNotFoundPhrase(venue));
  }
}
