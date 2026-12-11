import { upstreamApiError } from "@/lib/directions/upstreamError";
import { apiErrorResponse } from "@/lib/http/apiError";
import { callClaudeJson } from "@/lib/llm/claude";
import { serveMock } from "@/lib/mock/serveMock";
import { readSign } from "@/lib/sign/readSign";
import { parseSignCheckRequest, signCheckStaffPhrase } from "@/lib/sign/signCheckRequest";
import bothListed from "@/mocks/sign-check.both_listed.json";
import exit from "@/mocks/sign-check.exit.json";
import follow from "@/mocks/sign-check.follow.json";
import noTarget from "@/mocks/sign-check.no_target.json";
import notThisWay from "@/mocks/sign-check.not_this_way.json";
import transfer from "@/mocks/sign-check.transfer.json";
import unreadable from "@/mocks/sign-check.unreadable.json";

export const maxDuration = 30;

export async function POST(req: Request) {
  return serveMock(req, {
    default: follow,
    not_this_way: notThisWay,
    both_listed: bothListed,
    no_target: noTarget,
    unreadable,
    exit,
    transfer,
  }) ?? checkSign(req);
}

async function checkSign(req: Request): Promise<Response> {
  const request = parseSignCheckRequest(await req.json().catch(() => null));
  if (!request) return apiErrorResponse("BAD_INPUT", "Send one sign photo (JPG or PNG).");

  const { imageBase64, mediaType, target } = request;
  try {
    return Response.json(await readSign({ imageBase64, mediaType }, target, callClaudeJson));
  } catch (err) {
    return upstreamApiError(err, signCheckStaffPhrase(target));
  }
}
