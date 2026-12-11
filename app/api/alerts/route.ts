import { apiErrorResponse } from "@/lib/http/apiError";
import { serveMock } from "@/lib/mock/serveMock";
import alerts from "@/mocks/alerts.json";

export async function GET(req: Request) {
  return serveMock(req, { default: alerts }) ?? apiErrorResponse("INTERNAL", "Not implemented yet.");
}
