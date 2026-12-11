import { apiErrorResponse } from "@/lib/http/apiError";
import { serveMock } from "@/lib/mock/serveMock";
import grounded from "@/mocks/qa.grounded.json";
import ungrounded from "@/mocks/qa.ungrounded.json";

export async function POST(req: Request) {
  return serveMock(req, { default: grounded, ungrounded }) ?? apiErrorResponse("INTERNAL", "Not implemented yet.");
}
