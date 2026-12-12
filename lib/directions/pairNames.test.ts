import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { normalizeName } from "@/lib/sign/normalize";
import { pairTransitNames } from "./pairNames";

type Named = { name: string };
type Step = { properties: { type: string; stops?: Named[]; vehicles?: Named[] } };
type Raw = { status: string; routes: { steps: Step[] }[] };

function fixture(name: string): Raw {
  return JSON.parse(readFileSync(join(process.cwd(), "tests/fixtures/kakao", `${name}.json`), "utf8"));
}

function toEn(ko: Raw, rename: (name: string) => string = (n) => `EN:${n}`): Raw {
  const en: Raw = structuredClone(ko);
  for (const route of en.routes) {
    for (const step of route.steps) {
      for (const s of step.properties.stops ?? []) s.name = rename(s.name);
      for (const v of step.properties.vehicles ?? []) v.name = rename(v.name);
    }
  }
  return en;
}

describe("pairTransitNames", () => {
  const ko = fixture("transit.gwanghwamun-kspo");

  it("순서로 짝지어 역과 노선의 영어 이름 표를 만든다", () => {
    const names = pairTransitNames(ko, toEn(ko))!;
    expect(names.stations[normalizeName("광화문")]).toBe("EN:광화문");
    expect(names.stations[normalizeName("올림픽공원")]).toBe("EN:올림픽공원");
    expect(names.lines["5호선"]).toBe("EN:5호선");
  });

  it("버스 경로의 정류장과 버스 번호도 짝짓는다", () => {
    const hk = fixture("transit.hongdae-gocheok");
    const names = pairTransitNames(hk, toEn(hk))!;
    expect(names.lines["88"]).toBe("EN:88");
    expect(names.stations[normalizeName("고척스카이돔.동양미래대.성심병원")]).toBe("EN:고척스카이돔.동양미래대.성심병원");
  });

  it("영어 정류장 이름의 | 구분자를 가운뎃점으로 바꾼다", () => {
    const hk = fixture("transit.hongdae-gocheok");
    const en = toEn(hk, (n) => (n === "고척스카이돔.동양미래대.성심병원" ? "Gocheok Sky Dome|Dongyang Univ.| Sungsim Hosp." : `EN:${n}`));
    const names = pairTransitNames(hk, en)!;
    expect(names.stations[normalizeName("고척스카이돔.동양미래대.성심병원")]).toBe("Gocheok Sky Dome · Dongyang Univ. · Sungsim Hosp.");
  });

  it("괄호 부기를 떼고 키와 값을 만든다", () => {
    const en = toEn(ko, (n) => (n === "광화문(세종문화회관)" ? "Gwanghwamun(Sejong Center)" : `EN:${n}`));
    const names = pairTransitNames(ko, en)!;
    expect(names.stations[normalizeName("광화문")]).toBe("Gwanghwamun");
  });

  it("영어 이름이 한국어 이름과 같거나 비어 있으면 넣지 않는다", () => {
    const en = toEn(ko, (n) => (n.startsWith("광화문") ? n : n === "5호선" ? "" : `EN:${n}`));
    const names = pairTransitNames(ko, en)!;
    expect(names.stations).not.toHaveProperty(normalizeName("광화문"));
    expect(names.lines).not.toHaveProperty("5호선");
  });

  it("같은 키가 다시 나오면 처음 것을 둔다", () => {
    const en = toEn(ko);
    en.routes[1].steps.forEach((step) => {
      for (const v of step.properties.vehicles ?? []) if (v.name === "EN:5호선") v.name = "Other";
    });
    expect(pairTransitNames(ko, en)!.lines["5호선"]).toBe("EN:5호선");
  });

  it("경로 수가 다르면 null", () => {
    const en = toEn(ko);
    en.routes.pop();
    expect(pairTransitNames(ko, en)).toBeNull();
  });

  it("단계 종류가 다르면 null", () => {
    const en = toEn(ko);
    const step = en.routes[0].steps[0];
    step.properties.type = step.properties.type === "SUBWAY" ? "BUS" : "SUBWAY";
    expect(pairTransitNames(ko, en)).toBeNull();
  });

  it("단계 수가 다르면 null", () => {
    const en = toEn(ko);
    en.routes[0].steps.pop();
    expect(pairTransitNames(ko, en)).toBeNull();
  });

  it("정차역 수가 다르면 null", () => {
    const en = toEn(ko);
    en.routes[0].steps[0].properties.stops!.pop();
    expect(pairTransitNames(ko, en)).toBeNull();
  });

  it("vehicles 수가 다르면 null", () => {
    const en = toEn(ko);
    const step = en.routes[0].steps.find((s) => s.properties.vehicles)!;
    step.properties.vehicles!.push({ name: "extra" });
    expect(pairTransitNames(ko, en)).toBeNull();
  });

  it("status가 OK가 아니거나 영어 응답이 없으면 null", () => {
    expect(pairTransitNames(ko, { ...toEn(ko), status: "NO_RESULTS" })).toBeNull();
    expect(pairTransitNames(ko, null)).toBeNull();
    expect(pairTransitNames(null, toEn(ko))).toBeNull();
  });
});
