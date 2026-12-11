import { apiErrorResponse } from "@/lib/http/apiError";
import { serveMock } from "@/lib/mock/serveMock";
import bothListed from "@/mocks/sign-check.both_listed.json";
import follow from "@/mocks/sign-check.follow.json";
import noTarget from "@/mocks/sign-check.no_target.json";
import notThisWay from "@/mocks/sign-check.not_this_way.json";
import unreadable from "@/mocks/sign-check.unreadable.json";

export async function POST(req: Request) {
  return serveMock(req, {
    default: follow,
    not_this_way: notThisWay,
    both_listed: bothListed,
    no_target: noTarget,
    unreadable,
  }) ?? apiErrorResponse("INTERNAL", "Not implemented yet.");
}
