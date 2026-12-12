import type { AgentRequest, FanProfile } from "@/types/contracts";
import type { AgentDraft } from "./runAgent";
import { changeProfile } from "./profile";
import { ASK_STANDING_EN } from "./asks";

export function acceptFan(req: AgentRequest, fan: FanProfile, update: AgentDraft["fanUpdate"]) {
  const said = req.messages.at(-1)?.text.trim() ?? "";
  const previous = req.messages.at(-2);
  const askedNumber = previous?.role === "agent" && (previous.text === ASK_STANDING_EN || req.pendingQuestion === ASK_STANDING_EN);
  const patch: Partial<FanProfile> = {};
  if (update.seat === "standing" && /standing|스탠딩/i.test(said)) patch.seat = "standing";
  if (update.seat === "reserved" && /reserved|seated|seat|지정석|좌석/i.test(said)) patch.seat = "reserved";
  const n = update.standingNumber;
  const bare = askedNumber && /^(?:(?:my|entry|queue)?\s*(?:number|no\.?)\s*(?:is\s*)?)?(?:#\s*)?\d{1,5}(?:번(?:이요|입니다)?)?[.!]?$/i.test(said);
  const explicit = /(?:standing|스탠딩|정리번호|입장번호|queue number|entry number)(?:\s+(?:section\s+)?[A-Za-z](?:구역)?)?[\s,:#]*(?:number|no\.?)?\s*(\d{1,5})(?!\d|:|\s*(?:gate|번\s*게이트|시|구역))/i.exec(said);
  if ((patch.seat ?? fan.seat) === "standing" && n && n > 0 && n <= 99999 &&
      (Number(explicit?.[1]) === n || (bare && Number(said.match(/\d+/)?.[0]) === n))) patch.standingNumber = n;
  for (const k of ["section","wantedItem","session","bag"] as const) {
    const value = update[k]?.trim();
    if (value && said.toLowerCase().includes(value.toLowerCase())) patch[k] = value;
  }
  for (const k of ["goodsPreordered","wantsGoods"] as const) {
    if (typeof update[k] === "boolean") patch[k] = update[k];
  }
  if (update.ticketMethod) patch.ticketMethod = update.ticketMethod;
  if (/(?:not|isn't|am not|aren't)\s+(?:a\s+)?mobile(?:\s+ticket)?|(?:don't|do not|doesn't|does not)\s+have\s+(?:a\s+)?mobile\s+ticket|\bno\s+mobile\s+ticket\b|모바일\s*티켓\s*(?:이\s*)?(?:없|아니|아닌|아니라|아니고|아님)/iu.test(said)) {
    patch.ticketMethod = undefined;
  } else if (/\b(?:on[ -]?site|in[ -]?person|box office|will[ -]?call|ticket pickup)\b|현장\s*수령|직접\s*수령/iu.test(said)) {
    patch.ticketMethod = "pickup";
  } else if (/\bmobile(?:\s+ticket)?\b|모바일\s*티켓/iu.test(said)) {
    patch.ticketMethod = "mobile";
  } else if (/\bdelivered\b|배송\s*티켓/iu.test(said)) {
    patch.ticketMethod = "delivered";
  }
  if (update.visitDate && req.dates?.includes(update.visitDate)) patch.visitDate = update.visitDate;
  const next = changeProfile(fan, patch, req.dates);
  if (update.completed?.length && !/[?？]/.test(said)) {
    next.completed = [...new Set([...(next.completed ?? []), ...update.completed])];
  }
  return next;
}
