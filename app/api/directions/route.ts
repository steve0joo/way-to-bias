import { apiErrorResponse } from "@/lib/http/apiError";
import { serveMock } from "@/lib/mock/serveMock";
import route from "@/mocks/route.gwanghwamun-kspo.json";

export async function POST(req: Request) {
  return serveMock(req, { default: route }) ?? apiErrorResponse("INTERNAL", "Not implemented yet.");
}
