import { apiErrorResponse } from "@/lib/http/apiError";

export function serveMock(req: Request, variants: { default: unknown } & Record<string, unknown>): Response | null {
  const mock = new URL(req.url).searchParams.get("mock");
  if (process.env.MOCK_MODE !== "1") return null;
  if (mock === "error") return apiErrorResponse("UPSTREAM_ERROR", "Upstream service failed.");
  const body = mock !== null && Object.hasOwn(variants, mock) ? variants[mock] : variants.default;
  return Response.json(body);
}
