import type { FanProfile, VisitTask } from "@/types/contracts";

export const TASKS = ["ticket", "identity", "wristband", "goods", "locker", "entry"] as const;
export const TASK_LABEL: Record<VisitTask, string> = {
  ticket: "Ticket collected", identity: "ID checked", wristband: "Wristband received",
  goods: "MD collected", locker: "Bag stored", entry: "Entered",
};
export const EMPTY_PROFILE: FanProfile = { seat: "unknown", goodsPreordered: null };

export function cleanProfile(raw: unknown, dates?: string[]): FanProfile {
  const p = (raw ?? {}) as Partial<FanProfile>;
  const fan: FanProfile = {
    seat: p.seat === "standing" || p.seat === "reserved" ? p.seat : "unknown",
    goodsPreordered: typeof p.goodsPreordered === "boolean" ? p.goodsPreordered : null,
  };
  if (typeof p.wantsGoods === "boolean") fan.wantsGoods = p.wantsGoods;
  if (fan.seat === "standing" && typeof p.standingNumber === "number" && Number.isInteger(p.standingNumber) &&
      p.standingNumber > 0 && p.standingNumber <= 99999) fan.standingNumber = p.standingNumber;
  if (typeof p.visitDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(p.visitDate) &&
      (!dates?.length || dates.includes(p.visitDate))) fan.visitDate = p.visitDate;
  if (p.ticketMethod === "mobile" || p.ticketMethod === "pickup" || p.ticketMethod === "delivered") fan.ticketMethod = p.ticketMethod;
  for (const field of ["section", "wantedItem", "bag", "session"] as const) {
    const value = p[field];
    if (typeof value === "string" && value.trim()) fan[field] = value.trim().slice(0, 60);
  }
  if (Array.isArray(p.completed)) fan.completed = TASKS.filter((t) => p.completed?.includes(t));
  return fan;
}

export function changeProfile(fan: FanProfile, patch: Partial<FanProfile>, dates?: string[]) {
  const changedVisit = ("visitDate" in patch && patch.visitDate !== fan.visitDate) ||
    ("session" in patch && patch.session !== fan.session);
  const base = changedVisit ? { ...fan, completed: [], session: undefined, standingNumber: undefined } : fan;
  return cleanProfile({ ...base, ...patch }, dates);
}

export function visitSummary(fan: FanProfile) {
  return [fan.visitDate, fan.session, fan.seat === "standing" ? "Standing" : fan.seat === "reserved" ? "Reserved seat" : "",
    fan.section && `Section ${fan.section}`, fan.standingNumber && `#${fan.standingNumber}`,
    fan.ticketMethod, fan.wantedItem, fan.bag].filter(Boolean).join(" · ");
}

export function linePhrase(fan: FanProfile) {
  const seat = fan.seat === "standing" ? "스탠딩" : fan.seat === "reserved" ? "지정석" : "";
  const who = [seat, fan.section && fan.section + "구역", fan.standingNumber && fan.standingNumber + "번"].filter(Boolean).join(" ");
  const band = fan.completed?.includes("wristband");
  return {
    ko: (who ? who + "입니다. " : "") + (band ? "입장 팔찌는 받았습니다. " : "") + "어디에서 입장 대기를 하면 될까요?",
    en: [visitSummary(fan), band && "I have my wristband.", "Where should I line up?"].filter(Boolean).join(" "),
  };
}

export function seoulTime(now: string) {
  return new Date(Date.parse(now) + 9 * 3600000).toISOString().slice(0, 19) + "+09:00";
}
