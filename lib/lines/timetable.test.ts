import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { KoText, LineRef } from "@/types/contracts";
import { parseTimetable, type TimetableRow } from "./seoulData";
import { destinationsFromTimetables, targetsFromTimetable, type TimetableSides } from "./timetable";

function rows(name: string): TimetableRow[] {
  const raw = JSON.parse(readFileSync(join(process.cwd(), "tests/fixtures/seoul", `${name}.json`), "utf8"));
  const parsed = parseTimetable(raw);
  if (parsed === null) throw new Error(`fixture ${name} did not parse`);
  return parsed;
}

const gwanghwamun = { "1": rows("timetable.gwanghwamun.1"), "2": rows("timetable.gwanghwamun.2") };
const olympicPark = { "1": rows("timetable.olympicpark.1"), "2": rows("timetable.olympicpark.2") };

function row(trainNo: string, arriveSec: number, destination: string, express = false): TimetableRow {
  return { trainNo, arriveSec, departSec: arriveSec + 30, destination, express, terminates: false };
}

const LINE5: LineRef = { id: "5", name: { ko: "5호선", en: "Line 5" }, color: "#996CAC" };
const text = (ko: string): KoText => ({ ko, en: `${ko}-en` });

describe("destinationsFromTimetables", () => {
  it("광화문→올림픽공원: 두 역에 모두 서는 마천행이 reaching이다", () => {
    const d = destinationsFromTimetables({ board: gwanghwamun, alight: olympicPark });
    expect(d).not.toBeNull();
    expect(d!.reaching).toEqual(["마천"]);
    expect(d!.sameDirection).toEqual(["마천", "하남검단산"]);
    expect(d!.reverse).toEqual(["방화"]);
  });

  it("타는 방향의 INOUT_TAG를 함께 돌려준다", () => {
    const there = destinationsFromTimetables({ board: gwanghwamun, alight: olympicPark });
    const back = destinationsFromTimetables({ board: olympicPark, alight: gwanghwamun });
    expect(new Set([there!.tag, back!.tag])).toEqual(new Set(["1", "2"]));
  });

  it("올림픽공원→광화문: 방화행이 reaching이다", () => {
    const d = destinationsFromTimetables({ board: olympicPark, alight: gwanghwamun });
    expect(d).not.toBeNull();
    expect(d!.reaching).toEqual(["방화"]);
    expect(d!.reverse).toEqual(["마천"]);
  });

  it("내리는 역 도착이 타는 역 출발보다 이른 열차는 닿는 열차가 아니다", () => {
    const sides: TimetableSides = {
      board: { "1": [row("A", 2000, "마천")], "2": [] },
      alight: { "1": [row("A", 1000, "마천")], "2": [] },
    };
    expect(destinationsFromTimetables(sides)).toBeNull();
  });

  it("두 방향 모두 닿으면 걸리는 시간이 짧은 방향이 타는 방향이다", () => {
    const sides: TimetableSides = {
      board: {
        "1": [row("O1", 1000, "성수"), row("O2", 2000, "성수")],
        "2": [row("I1", 1000, "신도림"), row("I2", 2000, "신도림")],
      },
      alight: {
        "1": [row("O1", 4000, "성수"), row("O2", 5000, "성수")],
        "2": [row("I1", 1600, "신도림"), row("I2", 2600, "신도림")],
      },
    };
    const d = destinationsFromTimetables(sides);
    expect(d!.reaching).toEqual(["신도림"]);
    expect(d!.reverse).toEqual(["성수"]);
  });

  it("겹치는 열차 번호가 없으면 null이다", () => {
    const sides: TimetableSides = {
      board: { "1": [row("A", 1000, "마천")], "2": [row("B", 1000, "방화")] },
      alight: { "1": [row("C", 2000, "마천")], "2": [row("D", 2000, "방화")] },
    };
    expect(destinationsFromTimetables(sides)).toBeNull();
  });

  it("내리는 역 시간표가 둘 다 비어 있으면 null이다", () => {
    expect(destinationsFromTimetables({ board: gwanghwamun, alight: { "1": [], "2": [] } })).toBeNull();
  });

  it("expressOnly면 급행 열차의 종착역만 reaching이다", () => {
    const sides: TimetableSides = {
      board: { "1": [row("L1", 1000, "신논현"), row("E1", 1100, "중앙보훈병원", true)], "2": [row("R1", 1000, "개화")] },
      alight: { "1": [row("L1", 3000, "신논현"), row("E1", 2500, "중앙보훈병원", true)], "2": [] },
    };
    const d = destinationsFromTimetables(sides, { expressOnly: true });
    expect(d!.reaching).toEqual(["중앙보훈병원"]);
    expect(d!.sameDirection).toEqual(["신논현", "중앙보훈병원"]);
    expect(d!.reverse).toEqual(["개화"]);
  });

  it("expressOnly인데 닿는 급행이 없으면 null이다", () => {
    expect(destinationsFromTimetables({ board: gwanghwamun, alight: olympicPark }, { expressOnly: true })).toBeNull();
  });

  it("목록은 중복 없이 열차가 많은 종착역부터다", () => {
    const sides: TimetableSides = {
      board: {
        "1": [row("S", 900, "군자"), row("A", 1000, "마천"), row("H1", 1100, "하남검단산"), row("B", 1200, "마천"), row("H2", 1300, "하남검단산"), row("C", 1400, "마천")],
        "2": [row("X", 1000, "애오개"), row("Y", 1100, "방화"), row("Z", 1200, "방화")],
      },
      alight: { "1": [row("A", 3000, "마천"), row("B", 3200, "마천"), row("C", 3400, "마천")], "2": [] },
    };
    const d = destinationsFromTimetables(sides);
    expect(d!.reaching).toEqual(["마천"]);
    expect(d!.sameDirection).toEqual(["마천", "하남검단산", "군자"]);
    expect(d!.reverse).toEqual(["방화", "애오개"]);
  });

  it("타는 역에서 끝나는 열차는 닿는 열차로도, 종착역 목록으로도 세지 않는다", () => {
    const ending: TimetableRow = { trainNo: "E", arriveSec: 86400, departSec: 0, destination: "홍대입구", express: false, terminates: true };
    const sides: TimetableSides = {
      board: { "1": [ending], "2": [row("A", 1000, "성수"), { ...ending, trainNo: "E2" }] },
      alight: { "1": [row("E", 80000, "홍대입구")], "2": [row("A", 1600, "성수"), row("E2", 500, "홍대입구")] },
    };
    const d = destinationsFromTimetables(sides);
    expect(d!.reaching).toEqual(["성수"]);
    expect(d!.sameDirection).toEqual(["성수"]);
    expect(d!.reverse).toEqual([]);
  });
});

describe("targetsFromTimetable", () => {
  const destinations = destinationsFromTimetables({ board: gwanghwamun, alight: olympicPark })!;
  const input = {
    line: LINE5,
    from: { ko: "광화문", en: "Gwanghwamun" },
    to: { ko: "올림픽공원", en: "Olympic Park" },
    next: { ko: "종로3가", en: "Jongno 3(sam)-ga" },
    destinations,
    text,
  };

  it("광화문→올림픽공원의 탑승·승강장 기준을 만든다", () => {
    const { branch, platform } = targetsFromTimetable(input);
    expect(branch.follow).toEqual([text("마천")]);
    expect(branch.avoid).toEqual([text("하남검단산"), text("방화")]);
    expect(platform.follow).toEqual([text("마천"), text("하남검단산"), input.next]);
    expect(platform.avoid).toEqual([text("방화")]);
    for (const t of [branch, platform]) {
      expect(t.evidenceEn.startsWith("Seoul Open Data timetable")).toBe(true);
      expect(t.dataGaps).toEqual([]);
      expect(t.line).toEqual(LINE5);
      expect(t.toward).toEqual(input.next);
    }
    expect(branch.evidenceEn).toContain("마천");
    expect(branch.evidenceEn).toContain("광화문");
    expect(branch.evidenceEn).toContain("올림픽공원");
  });

  it("reaching에 있는 이름은 반대 방향 목록에 있어도 branch.avoid에 없다", () => {
    const { branch, platform } = targetsFromTimetable({
      ...input,
      destinations: { reaching: ["성수"], sameDirection: ["성수", "을지로입구"], reverse: ["성수", "신도림"] },
    });
    expect(branch.follow).toEqual([text("성수")]);
    expect(branch.avoid).toEqual([text("을지로입구"), text("신도림")]);
    expect(platform.avoid).toEqual([text("신도림")]);
  });

  it("next가 없으면 platform.follow는 같은 방향 종착역뿐이고 toward는 null이다", () => {
    const { platform, branch } = targetsFromTimetable({ ...input, next: null });
    expect(platform.follow).toEqual([text("마천"), text("하남검단산")]);
    expect(platform.toward).toBeNull();
    expect(branch.toward).toBeNull();
  });
});
