import { afterEach, describe, expect, it } from "vitest";
import { fanKey, savedProfile, saveProfile } from "./fanProfile";

afterEach(() => localStorage.clear());

describe("fanProfile storage", () => {
  it("starts unknown and keeps what the fan chose per venue", () => {
    expect(savedProfile("kspo-dome")).toEqual({ seat: "unknown", goodsPreordered: null });
    saveProfile("kspo-dome", { seat: "standing", goodsPreordered: false, wantsGoods: true });
    expect(savedProfile("kspo-dome")).toEqual({ seat: "standing", goodsPreordered: false, wantsGoods: true });
    expect(savedProfile("gocheok-sky-dome").seat).toBe("unknown");
  });

  it("treats broken storage as unknown", () => {
    localStorage.setItem(fanKey("kspo-dome"), "{oops");
    expect(savedProfile("kspo-dome")).toEqual({ seat: "unknown", goodsPreordered: null });
    localStorage.setItem(fanKey("kspo-dome"), JSON.stringify({ seat: "vip", goodsPreordered: "yes" }));
    expect(savedProfile("kspo-dome")).toEqual({ seat: "unknown", goodsPreordered: null });
  });
});
