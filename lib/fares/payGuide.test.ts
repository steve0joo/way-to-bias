import { describe, expect, it } from "vitest";
import type { PayFact } from "@/types/contracts";
import { getPayGuide } from "./payGuide";

const guide = getPayGuide();
const allFacts = (): PayFact[] =>
  guide.sections.flatMap((s) => [...s.facts, ...(s.options ?? []).flatMap((o) => o.facts)]);
const allText = () => allFacts().map((f) => f.textEn).join("\n");

describe("getPayGuide", () => {
  it("다섯 장이 which, top_up, ticket, refund, bus 순서다", () => {
    expect(guide.sections.map((s) => s.topic)).toEqual(["which", "top_up", "ticket", "refund", "bus"]);
    expect(guide.sections.map((s) => s.tabEn)).toEqual(["Which", "Top up", "Ticket", "Refund", "Bus"]);
  });

  it("장마다 영어만 쓴 제목과 사실이 하나 이상 있다", () => {
    for (const s of guide.sections) {
      expect(s.titleEn.trim()).not.toBe("");
      expect(s.titleEn).not.toMatch(/[가-힣]/);
      expect(s.facts.length + (s.options?.length ?? 0)).toBeGreaterThan(0);
    }
  });

  it("사실은 한 줄 영어 문장이고 mark는 네 값 중 하나다", () => {
    const facts = allFacts();
    expect(facts.length).toBeGreaterThan(0);
    for (const f of facts) {
      expect(["yes", "no", "step", "note"]).toContain(f.mark);
      expect(f.textEn.trim()).toBe(f.textEn);
      expect(f.textEn).not.toBe("");
      expect(f.textEn).not.toContain("\n");
      expect(f.textEn).not.toMatch(/[가-힣]/);
    }
  });

  it("which만 결제 수단 둘(T-money, 1회권)을 견준다", () => {
    const [which, ...rest] = guide.sections;
    expect(which.options?.map((o) => o.id)).toEqual(["tmoney", "single_ticket"]);
    for (const o of which.options ?? []) {
      expect(o.nameEn).not.toBe("");
      expect(o.facts.length).toBeGreaterThan(0);
    }
    for (const s of rest) expect(s).not.toHaveProperty("options");
  });

  it("표지 글자는 충전과 1회권 장에만 있고 환급 장에는 없다", () => {
    const sign = (topic: string) => guide.sections.find((s) => s.topic === topic)?.sign;
    expect(sign("top_up")).toEqual({ ko: "교통카드 충전", en: "Card top-up" });
    expect(sign("ticket")).toEqual({ ko: "승차권 발매기", en: "Ticket machine" });
    expect(guide.sections.find((s) => s.topic === "refund")).not.toHaveProperty("sign");
  });

  it("확인한 금액이 문장에 있다: 3,000원, 수수료 500원, +100원, 보증금 500원, 기본 운임 1,550원", () => {
    const text = allText();
    expect(text).toContain("3,000 won");
    expect(text).toContain("100 won");
    expect(text).toContain("500 won deposit");
    expect(text).toContain("500 won fee");
    expect(text).toContain("1,550 won");
  });

  it("근거를 확인하지 못한 내용(편의점 충전, 하차 벨, 환급기 순서)은 없다", () => {
    const text = allText().toLowerCase();
    expect(text).not.toContain("convenience");
    expect(text).not.toContain("stop button");
    expect(text).not.toContain("press stop");
    expect(text).not.toContain("coin");
    expect(text).not.toContain("insert");
  });

  it("출처에서 다시 확인하지 못한 내용(해외 발급 카드, 현금만, 새 발매기)은 없다", () => {
    const text = allText().toLowerCase();
    expect(text).not.toContain("foreign");
    expect(text).not.toContain("cash only");
    expect(text).not.toContain("newer");
    expect(text).toContain("top up with korean won cash");
  });

  it("1회권 금액을 계산해 적지 않는다", () => {
    expect(allText()).not.toMatch(/1,650|1,850/);
  });

  it("출처마다 이름, 주소, 확인 날짜가 있다", () => {
    expect(guide.sources).toHaveLength(8);
    for (const src of guide.sources) {
      expect(src.label.trim()).not.toBe("");
      expect(src.url).toMatch(/^https?:\/\//);
      expect(src.checkedAt).toBe("2026-12-12");
    }
    expect(new Set(guide.sources.map((s) => s.url)).size).toBe(8);
  });

  it("부를 때마다 같은 내용이다", () => {
    expect(getPayGuide()).toEqual(guide);
  });
});
