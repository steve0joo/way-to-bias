import { describe, expect, it } from "vitest";
import type { Venue } from "@/types/contracts";
import { getVenue, VENUES } from "./index";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const norm = (s: string) => s.normalize("NFKC").toLowerCase().replace(/[\s()[\]·.,'"\-_/]/g, "");
// 서울 대략 범위. 좌표를 뒤집어 넣거나(lat↔lng) 오타를 내면 걸린다
const inSeoul = (p: { lat: number; lng: number }) => p.lat > 37.4 && p.lat < 37.7 && p.lng > 126.7 && p.lng < 127.2;

describe("공연장 데이터", () => {
  it("두 공연장이 있고 getVenue로 찾는다", () => {
    expect(VENUES.map((v) => v.id).sort()).toEqual(["gocheok-sky-dome", "kspo-dome"]);
    expect(getVenue("kspo-dome")?.name.en).toContain("KSPO DOME");
    expect(getVenue("nope" as Venue["id"])).toBeUndefined();
  });

  describe.each(VENUES.map((v) => [v.id, v] as const))("%s", (_id, v) => {
    it("이름·주소·별칭이 있다", () => {
      expect(v.name.ko && v.name.en && v.address.ko && v.address.en).toBeTruthy();
      expect(v.aliases.length).toBeGreaterThan(0);
    });

    it("좌표가 서울 안이다", () => {
      expect(inSeoul(v.location)).toBe(true);
      for (const a of v.access) expect(inSeoul(a.exitLocation)).toBe(true);
      for (const f of v.facilities) if (f.location) expect(inSeoul(f.location)).toBe(true);
    });

    it("권장 경로(access[0])에 출구 번호가 있다", () => {
      expect(v.access.length).toBeGreaterThan(0);
      const a = v.access[0];
      expect(a.exitNo).toMatch(/^\d+(·\d+)*$/); // 공식 안내가 여러 출구면 "3·4"처럼 그대로 둔다
      if (a.walkMinutes !== undefined) expect(a.walkMinutes).toBeGreaterThan(0);
      expect(a.lines.length).toBeGreaterThan(0);
      expect(a.station.ko && a.station.en).toBeTruthy();
    });

    it("모든 출처에 확인 날짜가 있다", () => {
      const refs = [...v.sources, ...v.facilities.map((f) => f.source), ...v.events.map((e) => e.source)];
      expect(v.sources.length).toBeGreaterThan(0);
      for (const s of refs) {
        expect(s.label).toBeTruthy();
        expect(s.checkedAt).toMatch(ISO_DATE);
      }
    });

    it("공연별 정보는 출처 URL이 있다", () => {
      for (const f of v.facilities.filter((f) => f.eventSpecific)) expect(f.source.url).toMatch(/^https:\/\//);
      for (const e of v.events) expect(e.source.url).toMatch(/^https:\/\//);
    });

    it("시설 id가 겹치지 않고 공연장 id로 시작한다", () => {
      const ids = v.facilities.map((f) => f.id);
      expect(new Set(ids).size).toBe(ids.length);
      const prefix = v.id === "kspo-dome" ? "kspo-" : "gocheok-";
      for (const id of ids) expect(id.startsWith(prefix)).toBe(true);
    });

    it("시설마다 위치 설명이 한국어·영어로 있다", () => {
      for (const f of v.facilities) expect(f.name.ko && f.name.en && f.where.ko && f.where.en).toBeTruthy();
    });

    it("공연 날짜는 ISO 형식", () => {
      for (const e of v.events) for (const d of e.dates) expect(d).toMatch(ISO_DATE);
    });
  });

  it("두 공연장의 별칭이 서로 겹치지 않는다 (포스터 판정이 갈리지 않게)", () => {
    const [a, b] = VENUES.map((v) => v.aliases.map(norm));
    for (const x of a) for (const y of b) expect(x.includes(y) || y.includes(x)).toBe(false);
  });

  it("공연장 데이터에는 공연마다 바뀌는 정보가 없다 (다른 공연 주소에 그 공연 정보가 섞이지 않게)", () => {
    for (const v of VENUES) {
      expect(v.events).toEqual([]);
      expect(v.facilities.filter((f) => f.eventSpecific).map((f) => f.id)).toEqual([]);
    }
  });
});
