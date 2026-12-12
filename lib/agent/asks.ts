import type { AgentAsk, FanProfile } from "@/types/contracts";

export const ASK_SEAT_EN = "Is your ticket standing or a reserved seat?";
export const ASK_STANDING_EN = "What's your standing entry number?";
export const GREETING_EN = "Ask me about your trip, tickets or the venue.";
export const ASK_TEXT: Record<AgentAsk, string> = {
  seat: ASK_SEAT_EN, standing_number: ASK_STANDING_EN,
  visitDate: "Which date are you attending?", session: "Which performance time is on your ticket?",
  section: "Which section is on your ticket?", ticketMethod: "What does your ticket order page say: mobile, on-site pickup, or delivery?",
  wants_goods: "Do you want to buy MD on site?", clarify: "What would you like to pick up?",
};

export function needed(ask: AgentAsk, fan: FanProfile, dates?: string[]) {
  switch (ask) {
    case "seat": return fan.seat === "unknown";
    case "standing_number": return fan.seat === "standing" && !fan.standingNumber;
    case "wants_goods": return fan.wantsGoods === undefined && !fan.completed?.includes("goods");
    case "visitDate": return !fan.visitDate && dates?.length !== 1;
    case "clarify": return true;
    default: return !fan[ask];
  }
}
