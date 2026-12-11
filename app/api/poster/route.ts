import { apiErrorResponse } from "@/lib/http/apiError";
import { serveMock } from "@/lib/mock/serveMock";
import matched from "@/mocks/poster.matched.json";
import unsupportedVenue from "@/mocks/poster.unsupported_venue.json";

export async function POST(req: Request) {
  return serveMock(req, { default: matched, unsupported_venue: unsupportedVenue }) ?? apiErrorResponse("INTERNAL", "Not implemented yet.");
}
