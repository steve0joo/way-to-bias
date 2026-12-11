import { apiErrorResponse } from "@/lib/http/apiError";
import { serveMock } from "@/lib/mock/serveMock";
import accounts from "@/mocks/x.accounts.json";

export async function GET(req: Request) {
  return serveMock(req, { default: accounts }) ?? apiErrorResponse("INTERNAL", "Not implemented yet.");
}
