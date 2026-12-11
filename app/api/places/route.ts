import { upstreamApiError } from "@/lib/directions/upstreamError";
import { apiErrorResponse } from "@/lib/http/apiError";
import { serveMock } from "@/lib/mock/serveMock";
import { searchKeyword } from "@/lib/places/client";
import { parsePlaces } from "@/lib/places/parsePlaces";
import places from "@/mocks/places.json";

const MAX_QUERY_LENGTH = 100;

export async function GET(req: Request) {
  return serveMock(req, { default: places }) ?? searchPlaces(req);
}

async function searchPlaces(req: Request): Promise<Response> {
  const query = (new URL(req.url).searchParams.get("q") ?? "").trim();
  if (query === "" || query.length > MAX_QUERY_LENGTH) {
    return apiErrorResponse("BAD_INPUT", "Type a place name to search.");
  }

  const restKey = process.env.KAKAO_REST_KEY;
  if (!restKey) return apiErrorResponse("INTERNAL", "Place search isn't set up on the server.");

  const options = { restKey, fetch };
  const [ko, en] = await Promise.allSettled([
    searchKeyword(query, options),
    searchKeyword(query, { ...options, lang: "en" }),
  ]);
  if (ko.status === "rejected") return upstreamApiError(ko.reason);

  return Response.json(parsePlaces(query, ko.value, en.status === "fulfilled" ? en.value : undefined));
}
