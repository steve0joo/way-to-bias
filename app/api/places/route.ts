import { apiErrorResponse } from "@/lib/http/apiError";
import { serveMock } from "@/lib/mock/serveMock";
import places from "@/mocks/places.json";

export async function GET(req: Request) {
  return serveMock(req, { default: places }) ?? apiErrorResponse("INTERNAL", "Not implemented yet.");
}
