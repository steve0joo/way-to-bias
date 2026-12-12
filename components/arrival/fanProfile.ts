import type { FanProfile, SeatType } from "@/types/contracts";

const SEATS: SeatType[] = ["standing", "reserved", "unknown"];
export const EMPTY_PROFILE: FanProfile = { seat: "unknown", goodsPreordered: null };

export const fanKey = (key: string) => `choiae.fan.v2:${key}`;

export function savedProfile(key: string): FanProfile {
  try {
    const p = JSON.parse(localStorage.getItem(fanKey(key)) ?? "null") as Partial<FanProfile> | null;
    if (!p) return { ...EMPTY_PROFILE };
    const profile: FanProfile = {
      seat: SEATS.includes(p.seat as SeatType) ? (p.seat as SeatType) : "unknown",
      goodsPreordered: typeof p.goodsPreordered === "boolean" ? p.goodsPreordered : null,
    };
    if (typeof p.wantsGoods === "boolean") profile.wantsGoods = p.wantsGoods;
    return profile;
  } catch {
    return { ...EMPTY_PROFILE };
  }
}

export function saveProfile(key: string, profile: FanProfile): void {
  localStorage.setItem(fanKey(key), JSON.stringify(profile));
}
