import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import routeMock from "@/mocks/route.gwanghwamun-kspo.json";
import venueMock from "@/mocks/venue.kspo-dome.json";
import type { Origin, Route, RouteStep, Venue } from "@/types/contracts";
import { normalizeName } from "@/lib/sign/normalize";
import type { DirectionTargets } from "@/lib/lines/direction";
import type { RideTargets } from "@/lib/lines/resolveTargets";
import { buildRoute } from "./buildSteps";
import {
  parseTransit,
  parseTransitRoutes,
  parseWalk,
  type ParsedBus,
  type ParsedRide,
  type ParsedTransit,
  type ParsedTransitRoute,
  type ParsedWalk,
} from "./parseKakao";

function fixture(name: string): unknown {
  return JSON.parse(readFileSync(join(process.cwd(), "tests/fixtures/kakao", `${name}.json`), "utf8"));
}
const transit = (name: string): ParsedTransit => parseTransit(fixture(`transit.${name}`))!;
const walk = (name: string): ParsedWalk => parseWalk(fixture(`walk.${name}`))!;

const KSPO = venueMock as Venue;
const GOCHEOK: Venue = {
  id: "gocheok-sky-dome",
  name: { ko: "고척스카이돔", en: "Gocheok Sky Dome" },
  aliases: ["고척스카이돔"],
  address: { ko: "서울특별시 구로구 경인로 430", en: "430 Gyeongin-ro, Guro-gu, Seoul" },
  location: { lat: 37.4982, lng: 126.8671 },
  arrivalRadiusM: 80,
  access: [
    {
      station: { ko: "구일", en: "Guil" },
      lines: ["1호선"],
      exitNo: "2",
      exitLocation: { lat: 37.4963, lng: 126.8697 },
      walkMinutes: 8,
    },
  ],
  facilities: [],
  events: [],
  sources: [{ label: "테스트", checkedAt: "2026-12-11" }],
};

const NOW = "2026-12-11T22:00:00+09:00";
const origin = (label: string, lat: number, lng: number): Origin => ({
  label,
  location: { lat, lng },
  source: "preset",
});
const GWANGHWAMUN = origin("Gwanghwamun Square", 37.5726, 126.9769);
const HONGDAE = origin("Hongdae", 37.5563, 126.9233);

const ko = (texts: { ko: string }[]) => texts.map((t) => t.ko);
const ofKind = (route: Route, kind: RouteStep["kind"]) => route.steps.filter((s) => s.kind === kind);
const one = (route: Route, kind: RouteStep["kind"]) => {
  const list = ofKind(route, kind);
  expect(list).toHaveLength(1);
  return list[0];
};

function expectPathIndexes(route: Route) {
  let prev = 0;
  for (const s of route.steps) {
    expect(s.pathIndex).toBeGreaterThanOrEqual(prev);
    expect(s.pathIndex).toBeLessThan(route.path.length);
    prev = s.pathIndex;
  }
}

function gwanghwamun(overrides: Partial<Parameters<typeof buildRoute>[0]> = {}): Route {
  return buildRoute({
    origin: GWANGHWAMUN,
    venue: KSPO,
    transit: transit("gwanghwamun-kspo"),
    originWalk: walk("origin.gwanghwamun-kspo"),
    arrivalWalk: walk("exit3.kspo"),
    now: NOW,
    providerName: "kakao",
    ...overrides,
  });
}

describe("buildRoute: 광화문→KSPO DOME", () => {
  const route = gwanghwamun();
  const mockSteps = routeMock.steps;

  it("단계 순서가 목업과 같다", () => {
    expect(route.steps.map((s) => s.kind)).toEqual(mockSteps.map((s) => s.kind));
    route.steps.forEach((s, i) => {
      expect(s.index).toBe(i);
      expect(s.id).toBe(`s${String(i).padStart(2, "0")}`);
    });
  });

  it("ride: 17정거장, 올림픽공원에서 내린다", () => {
    const ride = one(route, "ride");
    expect(ride.stopsTotal).toBe(17);
    expect(ride.alightAt?.ko).toBe("올림픽공원");
    expect(ride.line?.id).toBe("5");
  });

  it("board: 첫 정거장 종로3가, 행선지 마천, ✓ 마천행 / ✕ 하남검단산행", () => {
    const board = one(route, "board");
    expect(board.firstStop?.ko).toBe("종로3가");
    expect(board.trainDestination?.ko).toBe("마천");
    expect(ko(board.lookFor)).toContain("마천행");
    expect(ko(board.avoid)).toContain("하남검단산행");
    expect(ko(board.lookFor)).not.toContain("급행");
    expect(board.dataGaps).toEqual([]);
  });

  it("갈림길 두 단계의 signCheck는 목업 s04·s05와 같고, 그 밖에는 개찰구·출구 단계에만 있다", () => {
    expect(route.steps.filter((s) => s.signCheck).map((s) => s.kind)).toEqual(["fare_gate", "platform_direction", "board", "exit"]);
    const withCheck = route.steps.filter((s) => s.kind === "platform_direction" || s.kind === "board");
    for (const step of withCheck) {
      const mock = mockSteps.find((m) => m.kind === step.kind)!;
      expect(step.signCheck!.stepId).toBe(step.id);
      expect(step.signCheck!.kind).toBe(step.kind);
      expect(step.signCheck!.atStation.ko).toBe("광화문");
      expect(ko(step.signCheck!.follow)).toEqual(ko(mock.signCheck!.follow));
      expect(ko(step.signCheck!.avoid)).toEqual(ko(mock.signCheck!.avoid));
    }
  });

  it("platform_direction: 방면 표지와 toward", () => {
    const p = one(route, "platform_direction");
    expect(ko(p.lookFor)).toContain("마천 방면");
    expect(ko(p.avoid)).toContain("방화 방면");
    expect(p.toward?.ko).toBe("종로3가");
  });

  it("출구: 출발 2번, 도착 3번(공연장 데이터가 카카오 4번을 이긴다)", () => {
    const first = route.steps[0];
    expect(first.exitNo).toBe("2");
    expect(first.station?.ko).toBe("광화문");
    expect(first.advance).toBe("geofence");
    expect(first.radiusM).toBe(30);
    expect(one(route, "station_entrance").exitNo).toBe("2");
    const exit = one(route, "exit");
    expect(exit.exitNo).toBe("3");
    expect(exit.anchor).toEqual(KSPO.access[0].exitLocation);
    expect(exit.radiusM).toBe(40);
    expect(exit.dataGaps).toEqual([]);

    const withKakao4 = gwanghwamun({ arrivalWalk: walk("arrival.gwanghwamun-kspo") });
    expect(one(withKakao4, "exit").exitNo).toBe("3");
  });

  it("transit_card와 fare_gate가 하나씩, fare_gate에 타는 곳과 5호선", () => {
    one(route, "transit_card");
    const gate = one(route, "fare_gate");
    expect(ko(gate.lookFor)).toEqual(["타는 곳", "5호선"]);
  });

  it("pathIndex가 줄지 않고 path 안에 있다. 지하 단계의 anchor·pathIndex가 같다", () => {
    expectPathIndexes(route);
    const underground = route.steps.slice(0, 6);
    for (const s of underground) {
      expect(s.anchor).toEqual(underground[0].anchor);
      expect(s.pathIndex).toBe(underground[0].pathIndex);
    }
    const last = route.path.length - 1;
    expect(route.steps.at(-1)!.pathIndex).toBe(last);
    expect(route.steps.at(-2)!.pathIndex).toBe(last);
    expect(route.steps.at(-1)!.anchor).toEqual(KSPO.location);
  });

  it("path에 바로 이어지는 같은 점이 없다", () => {
    for (let i = 1; i < route.path.length; i++) {
      expect(route.path[i]).not.toEqual(route.path[i - 1]);
    }
  });

  it("advance: 첫 walk·exit·마지막 walk만 geofence", () => {
    const geo = route.steps.filter((s) => s.advance === "geofence").map((s) => s.index);
    expect(geo).toEqual([0, 7, 8]);
    expect(route.steps[8].radiusM).toBe(KSPO.arrivalRadiusM);
  });

  it("모든 단계에 직원용 문장이 있고, arrive 밖에는 lookFor가 있다", () => {
    for (const s of route.steps) {
      expect(s.staffPhrase.ko).not.toBe("");
      expect(s.staffPhrase.en).not.toBe("");
      if (s.kind !== "arrive") expect(s.lookFor.length).toBeGreaterThan(0);
    }
  });

  it("summary와 provider", () => {
    expect(route.summary.mode).toBe("subway");
    expect(route.summary.transfers).toBe(0);
    expect(route.summary.lines.map((l) => l.id)).toEqual(["5"]);
    expect(route.summary.totalMinutes).toBe(52);
    expect(route.summary.walkMeters).toBe(236 + 655);
    expect(route.provider).toEqual({ name: "kakao", fetchedAt: NOW });
    expect(route.createdAt).toBe(NOW);
    expect(route.venueId).toBe("kspo-dome");
    expect(route.origin).toEqual(GWANGHWAMUN);
  });

  it("같은 입력이면 같은 결과", () => {
    expect(gwanghwamun()).toEqual(gwanghwamun());
  });
});

describe("buildRoute: 홍대→고척 (환승 1회)", () => {
  const route = buildRoute({
    origin: HONGDAE,
    venue: GOCHEOK,
    transit: transit("hongdae-gocheok"),
    originWalk: walk("origin.hongdae-gocheok"),
    arrivalWalk: walk("arrival.hongdae-gocheok"),
    now: NOW,
    providerName: "kakao",
  });

  it("transfer 1개, 첫 승차역에만 transit_card·fare_gate, 갈림길 단계 2개씩", () => {
    expect(route.steps.map((s) => s.kind)).toEqual([
      "walk", "station_entrance", "transit_card", "fare_gate", "platform_direction", "board", "ride",
      "transfer", "platform_direction", "board", "ride",
      "exit", "walk", "arrive",
    ]);
  });

  it("transfer: 신도림에서 1호선으로", () => {
    const t = one(route, "transfer");
    expect(t.station?.ko).toBe("신도림");
    expect(t.alightAt?.ko).toBe("신도림");
    expect(t.line?.id).toBe("1");
    expect(ko(t.lookFor)).toContain("1호선 갈아타는 곳");
  });

  it("2호선 board: 행선지 데이터 없음 → dataGaps, 다음 역 합정", () => {
    const board = ofKind(route, "board")[0];
    expect(board.line?.id).toBe("2");
    expect(board.trainDestination).toBeUndefined();
    expect(board.dataGaps).toContain("trainDestination");
    expect(board.firstStop?.ko).toBe("합정");
    expect(ko(board.lookFor).some((t) => t.endsWith("행"))).toBe(false);
  });

  it("1호선 board: follow 인천, avoid 신창, 행선지가 둘 이상이라 trainDestination 없음(틈 아님)", () => {
    const board = ofKind(route, "board")[1];
    expect(board.line?.id).toBe("1");
    expect(ko(board.signCheck!.follow)).toContain("인천");
    expect(ko(board.signCheck!.avoid)).toContain("신창");
    expect(board.trainDestination).toBeUndefined();
    expect(board.dataGaps).not.toContain("trainDestination");
    expect(board.firstStop?.ko).toBe("구로");
  });

  it("도착 출구는 공연장 데이터의 구일역 2번", () => {
    expect(one(route, "exit").exitNo).toBe("2");
    expect(route.steps[0].exitNo).toBe("8");
  });

  it("summary: 환승 1, 노선 2호선→1호선", () => {
    expect(route.summary.transfers).toBe(1);
    expect(route.summary.lines.map((l) => l.id)).toEqual(["2", "1"]);
    expect(route.summary.walkMeters).toBe(180 + 56 + 523);
  });

  it("pathIndex 규칙", () => {
    expectPathIndexes(route);
    const t = one(route, "transfer");
    const after = route.steps.slice(t.index, t.index + 3);
    for (const s of after) {
      expect(s.anchor).toEqual(t.anchor);
      expect(s.pathIndex).toBe(t.pathIndex);
    }
  });
});

describe("buildRoute: 홍대→KSPO (9호선 급행만)", () => {
  const route = buildRoute({
    origin: HONGDAE,
    venue: KSPO,
    transit: transit("hongdae-kspo"),
    originWalk: null,
    arrivalWalk: null,
    now: NOW,
    providerName: "kakao",
  });
  const boards = ofKind(route, "board");
  const rides = ofKind(route, "ride");

  it("9호선 board: 급행 표지와 express 안내, 행선지 중앙보훈병원, ✕ 개화", () => {
    const b9 = boards[1];
    expect(b9.line?.id).toBe("9");
    expect(ko(b9.lookFor)).toContain("급행");
    expect(b9.instructionEn.toLowerCase()).toContain("express");
    expect(b9.trainDestination?.ko).toBe("중앙보훈병원");
    expect(ko(b9.signCheck!.avoid)).toContain("개화");
  });

  it("9호선 ride: 급행 기준 10정거장, 제목에 express", () => {
    expect(rides[1].stopsTotal).toBe(10);
    expect(rides[1].titleEn.toLowerCase()).toContain("express");
    expect(rides[0].titleEn.toLowerCase()).not.toContain("express");
  });

  it("2호선 board에는 급행 표시가 없다", () => {
    expect(ko(boards[0].lookFor)).not.toContain("급행");
    expect(boards[0].instructionEn.toLowerCase()).not.toContain("express");
  });

  it("도착 출구는 공연장 데이터의 올림픽공원역 3번", () => {
    expect(one(route, "exit").exitNo).toBe("3");
  });

  it("도보가 없으면 출발지와 공연장을 경로 끝에 바로 잇는다", () => {
    expect(route.path[0]).toEqual(HONGDAE.location);
    expect(route.path.at(-1)).toEqual(KSPO.location);
    expectPathIndexes(route);
    expect(route.summary.walkMeters).toBe(96);
  });
});

describe("buildRoute: 출구 번호가 없을 때", () => {
  it("originWalk가 null이면 출발 쪽 exitNo 없이 dataGaps와 입구를 묻는 문장", () => {
    const route = gwanghwamun({ originWalk: null });
    for (const s of route.steps.slice(0, 2)) {
      expect(s.exitNo).toBeUndefined();
      expect(s.dataGaps).toContain("exitNo");
      expect(s.staffPhrase.ko).toContain("입구");
    }
    expect(route.steps[2].dataGaps).toEqual([]);
  });

  it("originWalk.exitNo가 null이어도 같다", () => {
    const route = gwanghwamun({ originWalk: { ...walk("origin.gwanghwamun-kspo"), exitNo: null } });
    expect(route.steps[0].exitNo).toBeUndefined();
    expect(route.steps[0].dataGaps).toEqual(["exitNo"]);
  });

  const noAccess: Venue = { ...KSPO, access: [{ ...KSPO.access[0], station: { ko: "몽촌토성", en: "Mongchontoseong" } }] };

  it("공연장 access가 하차역과 맞지 않으면 카카오 도보 안내문의 출구", () => {
    const route = gwanghwamun({ venue: noAccess, arrivalWalk: walk("arrival.gwanghwamun-kspo") });
    const exit = one(route, "exit");
    expect(exit.exitNo).toBe("4");
    expect(exit.dataGaps).toEqual([]);
    expectPathIndexes(route);
  });

  it("그것도 없으면 exitNo 없이 dataGaps와 출구를 묻는 문장", () => {
    const route = gwanghwamun({ venue: noAccess, arrivalWalk: null });
    const exit = one(route, "exit");
    expect(exit.exitNo).toBeUndefined();
    expect(exit.dataGaps).toEqual(["exitNo"]);
    expect(exit.staffPhrase.ko).toContain("출구");
    expect(exit.staffPhrase.ko).not.toMatch(/\d번 출구/);
    expectPathIndexes(route);
  });
});

describe("buildRoute: enNames", () => {
  it("역 이름의 en을 표에서 가져오고 ko는 그대로 둔다", () => {
    const route = buildRoute({
      origin: HONGDAE,
      venue: GOCHEOK,
      transit: transit("hongdae-gocheok"),
      originWalk: walk("origin.hongdae-gocheok"),
      arrivalWalk: walk("arrival.hongdae-gocheok"),
      now: NOW,
      providerName: "kakao",
      enNames: { stations: { [normalizeName("합정")]: "Hapjeong-EN" }, lines: {} },
    });
    const board = ofKind(route, "board")[0];
    expect(board.firstStop).toEqual({ ko: "합정", en: "Hapjeong-EN" });
  });

  it("행선지 이름의 en도 표의 값이다 (signCheck, trainDestination)", () => {
    const route = gwanghwamun({ enNames: { stations: { [normalizeName("마천")]: "Macheon-EN" }, lines: {} } });
    const board = one(route, "board");
    expect(board.signCheck!.follow[0]).toEqual({ ko: "마천", en: "Macheon-EN" });
    expect(board.trainDestination).toEqual({ ko: "마천", en: "Macheon-EN" });
    expect(board.lookFor).toContainEqual({ ko: "마천행", en: "Bound for Macheon-EN" });
    expect(board.signCheck!.evidenceEn).toBe(gwanghwamun().steps.find((s) => s.kind === "board")!.signCheck!.evidenceEn);
  });

  it("데이터에 없는 노선은 표의 영어 노선 이름을 쓴다", () => {
    const parsed = transit("gwanghwamun-kspo");
    const ride = parsed.segments.find((s) => s.kind === "ride")!;
    if (ride.kind === "ride") ride.lineName = "신분당선";
    const route = gwanghwamun({
      transit: parsed,
      enNames: { stations: {}, lines: { 신분당선: "Shinbundang Line" } },
    });
    const board = one(route, "board");
    expect(board.line?.name).toEqual({ ko: "신분당선", en: "Shinbundang Line" });
    expect(board.line?.color).toBe("#888888");
  });

  it("영어 이름이 마침표로 끝나도 문장에 마침표가 겹치지 않는다", () => {
    const route = gwanghwamun({
      enNames: { stations: { [normalizeName("올림픽공원")]: "Olympic Pk. Stn." }, lines: {} },
    });
    const sentences = route.steps.flatMap((s) => [s.instructionEn, s.staffPhrase.en, s.signCheck?.evidenceEn ?? ""]);
    for (const text of sentences) expect(text).not.toContain("..");
    expect(one(route, "exit").signCheck!.evidenceEn).toContain("Olympic Pk. Stn.");
    expect(one(route, "ride").instructionEn).toBe("Stay on until 올림픽공원 Olympic Pk. Stn.");
  });

  it("enNames가 null이거나 없으면 결과가 같다", () => {
    expect(gwanghwamun({ enNames: null })).toEqual(gwanghwamun());
  });
});

describe("buildRoute: rideTargets", () => {
  const text = (ko: string) => ({ ko, en: ko });
  const targets = (follow: string, evidenceEn: string): RideTargets => {
    const base: DirectionTargets = {
      line: null,
      follow: [text(follow)],
      avoid: [text("피할곳")],
      toward: text("종로3가"),
      evidenceEn,
      dataGaps: [],
    };
    return { branch: base, platform: { ...base, evidenceEn: `${evidenceEn} (platform)` }, source: "timetable" };
  };

  it("구간 기준이 있으면 노선 데이터 대신 그 값을 쓴다", () => {
    const route = gwanghwamun({ rideTargets: [targets("테스트행선지", "Seoul Open Data timetable: test")] });
    const board = one(route, "board");
    expect(board.trainDestination?.ko).toBe("테스트행선지");
    expect(board.signCheck?.follow[0].ko).toBe("테스트행선지");
    expect(board.signCheck?.evidenceEn).toBe("Seoul Open Data timetable: test");
    expect(one(route, "platform_direction").signCheck?.evidenceEn).toBe("Seoul Open Data timetable: test (platform)");
  });

  const LOOP = { follow: { ko: "내선순환", en: "Inner Circle Line" }, avoid: { ko: "외선순환", en: "Outer Circle Line" } };

  it("순환 이름이 있으면 승강장·승차 단계의 표지와 표지판 확인 기준 맨 앞에 그대로 넣는다", () => {
    const t = targets("남는행선지", "Seoul Open Data timetable: loop");
    t.loop = LOOP;
    const route = gwanghwamun({ rideTargets: [t] });
    expect(ko(one(route, "platform_direction").lookFor)).toEqual(["내선순환", "남는행선지 방면"]);
    expect(ko(one(route, "board").lookFor)).toEqual(["내선순환", "남는행선지행"]);
    for (const kind of ["platform_direction", "board"] as const) {
      const step = one(route, kind);
      expect(ko(step.avoid)).toContain("외선순환");
      expect(ko(step.signCheck!.follow)).toEqual(["내선순환", "남는행선지"]);
      expect(ko(step.signCheck!.avoid)).toEqual(["피할곳", "외선순환"]);
    }
  });

  it("순환 구간은 종착역이 아니라 순환 이름과 다음 역으로 안내한다", () => {
    const t = targets("성수", "Seoul Open Data timetable: loop");
    t.branch = { ...t.branch, follow: [] };
    t.platform = { ...t.platform, follow: [text("종로3가")] };
    t.loop = LOOP;
    const route = gwanghwamun({ rideTargets: [t] });
    const board = one(route, "board");
    const platform = one(route, "platform_direction");
    expect(board.titleEn).toBe("Board the Inner Circle Line train");
    expect(board.instructionEn).toContain("Only board trains marked 내선순환 (Inner Circle Line).");
    expect(board.trainDestination).toBeUndefined();
    expect(ko(board.signCheck!.follow)).toEqual(["내선순환"]);
    expect(platform.titleEn).toBe("Platform to 종로3가");
    expect(platform.staffPhrase?.ko).toBe("종로3가 방면 타는 곳이 여기 맞나요?");
  });

  it("rideTargets가 [null]이면 필드가 없을 때와 같다", () => {
    expect(gwanghwamun({ rideTargets: [null] })).toEqual(gwanghwamun());
  });

  it("follow가 둘 이상이면 trainDestination을 넣지 않는다", () => {
    const t = targets("가", "Seoul Open Data timetable: two");
    t.branch = { ...t.branch, follow: [text("가"), text("나")] };
    const board = one(gwanghwamun({ rideTargets: [t] }), "board");
    expect(board.trainDestination).toBeUndefined();
    expect(ko(board.signCheck!.follow)).toEqual(["가", "나"]);
  });

  it("따라갈 이름이 없는 단계에는 signCheck를 붙이지 않는다", () => {
    const t = targets("가", "Seoul Open Data timetable: none");
    t.branch = { ...t.branch, follow: [] };
    t.platform = { ...t.platform, follow: [] };
    const route = gwanghwamun({ rideTargets: [t] });
    expect(one(route, "board").signCheck).toBeUndefined();
    expect(one(route, "platform_direction").signCheck).toBeUndefined();
  });

  it("홍대→고척: 첫 구간만 넘긴 값을 쓰고 둘째는 노선 데이터", () => {
    const input = {
      origin: HONGDAE,
      venue: GOCHEOK,
      transit: transit("hongdae-gocheok"),
      originWalk: walk("origin.hongdae-gocheok"),
      arrivalWalk: walk("arrival.hongdae-gocheok"),
      now: NOW,
      providerName: "kakao",
    };
    const plain = ofKind(buildRoute(input), "board");
    const boards = ofKind(buildRoute({ ...input, rideTargets: [targets("테스트행선지", "Seoul Open Data timetable: x"), null] }), "board");
    expect(boards[0].trainDestination?.ko).toBe("테스트행선지");
    expect(boards[0].signCheck?.evidenceEn).toBe("Seoul Open Data timetable: x");
    expect(boards[1]).toEqual(plain[1]);
  });
});

describe("buildRoute: 버스가 낀 경로", () => {
  const routes = parseTransitRoutes(fixture("transit.gwanghwamun-kspo"))!;
  const build = (transit: ParsedTransitRoute, overrides: Partial<Parameters<typeof buildRoute>[0]> = {}) =>
    buildRoute({
      origin: GWANGHWAMUN,
      venue: KSPO,
      transit,
      originWalk: walk("origin.gwanghwamun-kspo"),
      arrivalWalk: walk("exit3.kspo"),
      now: NOW,
      providerName: "kakao",
      ...overrides,
    });
  const kinds = (route: Route) => route.steps.map((s) => s.kind);
  const busOf = (transit: ParsedTransitRoute, n = 0) => transit.segments.filter((s): s is ParsedBus => s.kind === "bus")[n];

  function expectWellFormed(route: Route) {
    route.steps.forEach((s, i) => {
      expect(s.index).toBe(i);
      expect(s.id).toBe(`s${String(i).padStart(2, "0")}`);
    });
    expectPathIndexes(route);
    for (const s of route.steps) {
      expect(s.staffPhrase.ko).not.toBe("");
      expect(s.staffPhrase.en).not.toBe("");
      if (s.kind !== "arrive") expect(s.lookFor.length).toBeGreaterThan(0);
    }
  }

  it("14번(버스 한 번): 단계 순서, mode bus, lines 없음", () => {
    const route = build(routes[14]);
    expect(kinds(route)).toEqual(["walk", "bus_stop", "transit_card", "bus_board", "bus_ride", "walk", "arrive"]);
    expect(route.summary.mode).toBe("bus");
    expect(route.summary.lines).toEqual([]);
    expect(route.summary.transfers).toBe(routes[14].transfers);
    expect(route.summary.totalMinutes).toBe(Math.round(routes[14].totalSec / 60));
    expectWellFormed(route);
  });

  it("14번 bus_board: buses가 카카오 순서, 번호 칩, 갈림길·노선 필드 없음. bus_stop에는 buses 없음", () => {
    const route = build(routes[14]);
    const bus = busOf(routes[14]);
    const board = one(route, "bus_board");
    expect(board.buses).toEqual(bus.buses);
    expect(board.lookFor).toEqual(bus.buses.map((b) => ({ ko: b.name, en: b.name })));
    expect(bus.buses[0].name).toBe("N31(심야)");
    expect(board.titleEn).toBe("Take bus N31 (Night)");
    expect(board.advance).toBe("manual");
    for (const s of [board, one(route, "bus_stop"), one(route, "bus_ride")]) {
      if (s.kind !== "bus_stop") expect(s.signCheck).toBeUndefined();
      expect(s.line).toBeUndefined();
      expect(s.trainDestination).toBeUndefined();
      expect(s.toward).toBeUndefined();
      expect(s.exitNo).toBeUndefined();
      expect(s.avoid).toEqual([]);
      expect(s.dataGaps).toEqual([]);
      expect(s.station?.ko).toBe(bus.stops[0]);
      expect(s.alightAt?.ko).toBe(bus.stops.at(-1));
      expect(s.stopsTotal).toBe(bus.stops.length - 1);
    }
    const stop = one(route, "bus_stop");
    expect(stop.buses).toBeUndefined();
    expect(stop.titleEn).toBe(`Go to ${bus.stops[0]} stop`);
    expect(stop.lookFor).toEqual([{ ko: bus.stops[0], en: bus.stops[0] }]);
    expect(stop.advance).toBe("geofence");
    expect(stop.radiusM).toBe(30);
    expect(stop.anchor).toEqual(bus.points[0]);
    expect(stop.staffPhrase.ko).toBe(`${bus.stops[0]} 버스 정류장이 어디예요?`);
    expect(board.staffPhrase.ko).toBe(`이 버스 ${bus.stops.at(-1)} 가요?`);
  });

  it("14번 bus_ride: stopsTotal, 내릴 정류장, geofence 30, buses, 마지막 점", () => {
    const route = build(routes[14]);
    const bus = busOf(routes[14]);
    const ride = one(route, "bus_ride");
    expect(ride.stopsTotal).toBe(bus.stops.length - 1);
    expect(ride.alightAt?.ko).toBe(bus.stops.at(-1));
    expect(ride.advance).toBe("geofence");
    expect(ride.radiusM).toBe(30);
    expect(ride.buses).toEqual(bus.buses);
    expect(ride.anchor).toEqual(bus.points.at(-1));
    expect(ride.titleEn).toBe(`Ride ${bus.stops.length - 1} stops to ${bus.stops.at(-1)}`);
    expect(ride.staffPhrase.ko).toBe(`${bus.stops.at(-1)}에서 내려요. 알려 주세요.`);
  });

  it("14번 첫 walk는 정류장으로, 출구 번호 없음. 마지막 walk에 출구 문구 없음", () => {
    const route = build(routes[14]);
    const bus = busOf(routes[14]);
    const first = route.steps[0];
    expect(first.station?.ko).toBe(bus.stops[0]);
    expect(first.exitNo).toBeUndefined();
    expect(first.dataGaps).toEqual([]);
    expect(first.titleEn).not.toMatch(/Exit/);
    expect(first.advance).toBe("geofence");
    expect(first.radiusM).toBe(30);
    expect(route.steps.at(-2)!.instructionEn).not.toMatch(/Exit/);
    expect(route.path.at(-1)).toEqual(walk("exit3.kspo").points.at(-1));
  });

  it("originWalk가 없으면 거리 없이 정류장으로 안내한다", () => {
    const first = build(routes[14], { originWalk: null }).steps[0];
    expect(first.instructionEn).not.toMatch(/\d+ m/);
    expect(first.dataGaps).toEqual([]);
  });

  it("bus_board: 버스가 여럿이면 모두 보이고 어느 것이든 된다고 말한다", () => {
    const route = build(routes[6]);
    const bus = busOf(routes[6], 1);
    expect(bus.buses.length).toBe(3);
    const board = ofKind(route, "bus_board")[1];
    expect(board.titleEn).toBe(`Take bus ${bus.buses[0].name}, ${bus.buses[1].name} or ${bus.buses[2].name}`);
    expect(board.buses).toEqual(bus.buses);
    expect(board.instructionEn.toLowerCase()).toMatch(/any|either/);
  });

  it("10번(BUS, BUS): transit_card 한 번, 사이 walk 없음", () => {
    const route = build(routes[10]);
    expect(kinds(route)).toEqual([
      "walk", "bus_stop", "transit_card", "bus_board", "bus_ride", "bus_stop", "bus_board", "bus_ride", "walk", "arrive",
    ]);
    expectWellFormed(route);
  });

  it("5번(BUS, WALKING, BUS): 두 버스 사이에 walk 하나", () => {
    const route = build(routes[5]);
    expect(kinds(route)).toEqual([
      "walk", "bus_stop", "transit_card", "bus_board", "bus_ride", "walk", "bus_stop", "bus_board", "bus_ride", "walk", "arrive",
    ]);
    const link = route.steps[5];
    const next = busOf(routes[5], 1);
    const linkSeg = routes[5].segments[1];
    expect(link.station?.ko).toBe(next.stops[0]);
    expect(link.advance).toBe("geofence");
    expect(link.radiusM).toBe(30);
    expect(link.signCheck).toBeUndefined();
    expect(link.instructionEn).toContain(`${Math.round(linkSeg.distanceM / 10) * 10} m`);
    expect(link.instructionEn).toContain(`${Math.max(1, Math.round(linkSeg.durationSec / 60))} min`);
    expect(route.summary.walkMeters).toBe(
      walk("origin.gwanghwamun-kspo").distanceM + linkSeg.distanceM + walk("exit3.kspo").distanceM,
    );
    expectWellFormed(route);
  });

  it("1번(SUBWAY, WALKING, BUS): 가운데 exit는 출구 번호 모름, mode bus_and_subway, lines는 지하철만", () => {
    const route = build(routes[1]);
    expect(kinds(route)).toEqual([
      "walk", "station_entrance", "transit_card", "fare_gate", "platform_direction", "board", "ride", "exit",
      "walk", "bus_stop", "bus_board", "bus_ride", "walk", "arrive",
    ]);
    const exit = one(route, "exit");
    expect(exit.exitNo).toBeUndefined();
    expect(exit.dataGaps).toContain("exitNo");
    expect(exit.staffPhrase.ko).not.toMatch(/\d번 출구/);
    expect(route.summary.mode).toBe("bus_and_subway");
    expect(route.summary.lines.map((l) => l.id)).toEqual(["5"]);
    expect(route.steps.filter((s) => s.signCheck).map((s) => s.kind)).toEqual(["fare_gate", "platform_direction", "board", "bus_stop"]);
    expectWellFormed(route);
  });

  it("8번(BUS, WALKING, SUBWAY, WALKING, SUBWAY): transit_card는 버스 쪽 한 번, fare_gate·transfer 한 번, 마지막 exit는 공연장 출구", () => {
    const transit = routes[8];
    const lastRide = transit.segments.filter((s): s is ParsedRide => s.kind === "ride").at(-1)!;
    const lastStop = lastRide.stops.at(-1)!;
    const venue: Venue = { ...KSPO, access: [{ ...KSPO.access[0], station: { ko: lastStop, en: lastStop }, exitNo: "7" }] };
    const route = build(transit, { venue });
    expect(kinds(route)).toEqual([
      "walk", "bus_stop", "transit_card", "bus_board", "bus_ride", "walk",
      "station_entrance", "fare_gate", "platform_direction", "board", "ride",
      "transfer", "platform_direction", "board", "ride", "exit", "walk", "arrive",
    ]);
    const exit = one(route, "exit");
    expect(exit.exitNo).toBe("7");
    expect(exit.anchor).toEqual(venue.access[0].exitLocation);
    expect(route.summary.lines.map((l) => l.id)).toEqual(["2", "8"]);
    expectWellFormed(route);
  });

  it("지하철 묶음이 둘(SUBWAY, WALKING, BUS, WALKING, SUBWAY): fare_gate 두 번, transit_card 한 번", () => {
    const [ride5, link, bus] = routes[1].segments;
    const transit: ParsedTransitRoute = {
      mode: "bus_and_subway",
      totalSec: 3600,
      transfers: 2,
      segments: [ride5, link, bus, link, routes[0].segments[0]],
    };
    const route = build(transit);
    expect(kinds(route)).toEqual([
      "walk", "station_entrance", "transit_card", "fare_gate", "platform_direction", "board", "ride", "exit",
      "walk", "bus_stop", "bus_board", "bus_ride",
      "walk", "station_entrance", "fare_gate", "platform_direction", "board", "ride", "exit", "walk", "arrive",
    ]);
    expect(ofKind(route, "exit")[0].dataGaps).toContain("exitNo");
    expect(ofKind(route, "exit")[1].exitNo).toBe("3");
    expect(ofKind(route, "station_entrance")[1].exitNo).toBeUndefined();
    expectWellFormed(route);
  });

  it("정류장 영어 이름이 마침표로 끝나도 문장에 마침표가 겹치지 않는다", () => {
    const bus = busOf(routes[14]);
    const stops = Object.fromEntries(bus.stops.map((name) => [normalizeName(name), "Tax Off."]));
    const route = build(routes[14], { enNames: { stations: stops, lines: {} } });
    const sentences = route.steps.flatMap((s) => [s.instructionEn, s.staffPhrase.en, s.signCheck?.evidenceEn ?? ""]);
    for (const text of sentences) expect(text).not.toContain("..");
    expect(one(route, "bus_stop").instructionEn).toContain("Tax Off.");
  });

  it("정류장 영어 이름은 enNames에 있으면 그 값, 없으면 한국어 그대로", () => {
    const bus = busOf(routes[14]);
    const named = build(routes[14], {
      enNames: { stations: { [normalizeName(bus.stops[0])]: "Stop-EN" }, lines: {} },
    });
    expect(one(named, "bus_stop").station).toEqual({ ko: bus.stops[0], en: "Stop-EN" });
    expect(one(named, "bus_stop").staffPhrase.en).toBe("Where is the Stop-EN bus stop?");
    expect(one(build(routes[14]), "bus_stop").station).toEqual({ ko: bus.stops[0], en: bus.stops[0] });
  });

  it("모든 경로에서 id가 이어지고 pathIndex가 줄지 않는다", () => {
    for (const transit of routes) expectWellFormed(build(transit));
  });

  it("summary.fareWon은 카카오 요금 그대로이고, 요금이 없으면 키가 없다", () => {
    expect(build(routes[0]).summary.fareWon).toEqual({ min: 1750, max: 1750 });
    expect(build(routes[13]).summary.fareWon).toEqual({ min: 1750, max: 1850 });
    expect(build({ ...routes[0], fare: undefined }).summary).not.toHaveProperty("fareWon");
  });

  it("지하철만 있는 경로는 ParsedTransitRoute로 넘겨도 mode와 id 말고는 같다", () => {
    const route = build(routes[0]);
    const old = gwanghwamun();
    expect(route.summary.mode).toBe("subway");
    expect(route.id).toBe(old.id.replace("-subway-", "-r0-"));
    expect({ ...route, id: old.id }).toEqual(old);
  });
});

describe("buildRoute: 환승 카드와 판정 대상", () => {
  const line = (n: string) => ({ ko: `${n}호선`, en: `Line ${n}` });
  const hongdaeKspo = (overrides: Partial<Parameters<typeof buildRoute>[0]> = {}) =>
    buildRoute({
      origin: HONGDAE,
      venue: KSPO,
      transit: transit("hongdae-kspo"),
      originWalk: null,
      arrivalWalk: null,
      now: NOW,
      providerName: "kakao",
      ...overrides,
    });
  const withLines = (lines: { ko: string; en: string }[]): RideTargets => {
    const base: DirectionTargets = {
      line: null,
      follow: [{ ko: "중앙보훈병원", en: "VHS Medical Center" }],
      avoid: [{ ko: "개화", en: "Gaehwa" }],
      toward: { ko: "국회의사당", en: "National Assembly" },
      evidenceEn: "Seoul Open Data timetable: test",
      dataGaps: [],
    };
    return { branch: base, platform: base, source: "timetable", linesAtBoarding: lines };
  };

  it("환승 단계: 걷는 거리 96m, 4분, dataGaps 없음, 칸 필드 없음, 갈아타는 곳을 묻는 문장", () => {
    const step = one(hongdaeKspo(), "transfer");
    expect(step.walkMeters).toBe(96);
    expect(step.walkMinutes).toBe(4);
    expect(step.dataGaps).toEqual([]);
    expect("transferCar" in step).toBe(false);
    expect(step.staffPhrase.ko).toContain("갈아타는 곳");
    expect(step.avoid).toEqual([]);
  });

  it("환승 단계의 toward는 다음 platform_direction과 같고 안내 문장에 시간과 방면이 있다", () => {
    const route = hongdaeKspo();
    const step = one(route, "transfer");
    const nextPlatform = route.steps.slice(step.index + 1).find((s) => s.kind === "platform_direction")!;
    const nextBoard = route.steps.slice(step.index + 1).find((s) => s.kind === "board")!;
    expect(step.toward).toBeDefined();
    expect(step.toward).toEqual(nextPlatform.toward);
    expect(step.trainDestination).toEqual(nextBoard.trainDestination);
    expect(step.instructionEn).toContain("4 min");
    expect(step.instructionEn).toContain("100 m");
    expect(step.instructionEn).toContain("toward");
    expect(step.instructionEn).toContain(`(${nextBoard.trainDestination!.ko}`);
  });

  it("다음 구간의 linesAtBoarding이 있으면 avoid는 갈아탈 노선을 뺀 전부", () => {
    const step = one(hongdaeKspo({ rideTargets: [null, withLines([line("2"), line("9")])] }), "transfer");
    const sc = step.signCheck!;
    expect(sc.stepId).toBe(step.id);
    expect(sc.kind).toBe("transfer");
    expect(sc.line?.id).toBe("9");
    expect(sc.atStation.ko).toBe("당산");
    expect(sc.follow).toEqual([line("9")]);
    expect(sc.avoid).toEqual([line("2")]);
    expect(sc.evidenceEn).toContain("Seoul Open Data");
    expect(sc.evidenceEn).toBe(
      "Your route changes to Line 9 at 당산 Dangsan. Seoul Open Data lists 2호선 Line 2, 9호선 Line 9 at this station.",
    );
  });

  it("세 노선 역에서 4호선 → 5호선이면 avoid는 2호선, 4호선", () => {
    const parsed = transit("hongdae-kspo");
    const rides = parsed.segments.filter((s): s is ParsedRide => s.kind === "ride");
    const segments = parsed.segments.map((s) =>
      s === rides[0] ? { ...s, lineName: "4호선" } : s === rides[1] ? { ...s, lineName: "5호선" } : s,
    );
    const route = hongdaeKspo({
      transit: { ...parsed, segments },
      rideTargets: [null, withLines([line("2"), line("4"), line("5")])],
    });
    const sc = one(route, "transfer").signCheck!;
    expect(sc.follow).toEqual([line("5")]);
    expect(sc.avoid).toEqual([line("2"), line("4")]);
  });

  it("rideTargets가 없으면 avoid는 타고 온 노선 하나이고 Seoul Open Data를 말하지 않는다", () => {
    const sc = one(hongdaeKspo(), "transfer").signCheck!;
    expect(sc.follow).toEqual([line("9")]);
    expect(sc.avoid).toEqual([line("2")]);
    expect(sc.evidenceEn).toBe("Your route changes to Line 9 at 당산 Dangsan.");
    expect(sc.evidenceEn).not.toContain("Seoul Open Data");
  });

  it("다음 board에 trainDestination이 없으면 환승 단계에도 없고 괄호가 없다", () => {
    const t = withLines([line("2"), line("9")]);
    t.branch = { ...t.branch, follow: [{ ko: "가", en: "Ga" }, { ko: "나", en: "Na" }] };
    const step = one(hongdaeKspo({ rideTargets: [null, t] }), "transfer");
    expect(step.trainDestination).toBeUndefined();
    expect(step.instructionEn).toContain("toward");
    expect(step.instructionEn).not.toContain("trains)");
  });

  it("다음 platform에 toward가 없으면 Then take 문장이 없다", () => {
    const t = withLines([line("2"), line("9")]);
    t.platform = { ...t.platform, toward: null };
    const route = hongdaeKspo({ rideTargets: [null, t] });
    const step = one(route, "transfer");
    const nextPlatform = route.steps.slice(step.index + 1).find((s) => s.kind === "platform_direction")!;
    expect(nextPlatform.toward).toBeUndefined();
    expect(step.toward).toBeUndefined();
    expect(step.instructionEn).not.toContain("Then take");
  });

  it("광화문→KSPO: 공연장 데이터 출구 3·4면 exit 판정 대상은 두 출구", () => {
    const venue: Venue = { ...KSPO, access: [{ ...KSPO.access[0], exitNo: "3·4" }] };
    const step = one(gwanghwamun({ venue }), "exit");
    const sc = step.signCheck!;
    expect(sc.stepId).toBe(step.id);
    expect(sc.kind).toBe("exit");
    expect(sc.line?.id).toBe("5");
    expect(sc.atStation.ko).toBe("올림픽공원");
    expect(sc.follow).toEqual([
      { ko: "3번 출구", en: "Exit 3" },
      { ko: "4번 출구", en: "Exit 4" },
    ]);
    expect(sc.avoid).toEqual([]);
    expect(sc.evidenceEn).toContain("venue data");
    expect(sc.evidenceEn).toContain("Exit 3·4");
    expect(step.avoid).toEqual([]);
  });

  it("공연장 데이터에 역이 없고 카카오 도보 안내문의 출구를 쓰면 follow 하나, 근거는 Kakao", () => {
    const noAccess: Venue = { ...KSPO, access: [] };
    const sc = one(gwanghwamun({ venue: noAccess, arrivalWalk: walk("arrival.gwanghwamun-kspo") }), "exit").signCheck!;
    expect(sc.follow).toEqual([{ ko: "4번 출구", en: "Exit 4" }]);
    expect(sc.evidenceEn).toContain("Kakao");
    expect(sc.evidenceEn).toContain("Exit 4");
  });

  it("출구 번호를 모르는 exit에는 signCheck가 없다", () => {
    const noAccess: Venue = { ...KSPO, access: [] };
    expect(one(gwanghwamun({ venue: noAccess, arrivalWalk: null }), "exit").signCheck).toBeUndefined();
    const busAfter = buildRoute({
      origin: GWANGHWAMUN,
      venue: KSPO,
      transit: parseTransitRoutes(fixture("transit.gwanghwamun-kspo"))![1],
      originWalk: null,
      arrivalWalk: null,
      now: NOW,
      providerName: "kakao",
    });
    expect(one(busAfter, "exit").signCheck).toBeUndefined();
  });

  it("signCheck는 platform_direction, board, transfer, 번호 있는 exit, fare_gate, bus_stop에만 붙고 stepId가 단계 id와 같다", () => {
    const allowed = new Set(["platform_direction", "board", "transfer", "exit", "fare_gate", "bus_stop"]);
    const routes = [
      hongdaeKspo(),
      gwanghwamun(),
      ...parseTransitRoutes(fixture("transit.gwanghwamun-kspo"))!.map((t) =>
        buildRoute({ origin: GWANGHWAMUN, venue: KSPO, transit: t, originWalk: null, arrivalWalk: null, now: NOW, providerName: "kakao" }),
      ),
    ];
    for (const route of routes) {
      for (const s of route.steps) {
        if (!s.signCheck) continue;
        expect(allowed.has(s.kind)).toBe(true);
        expect(s.signCheck.stepId).toBe(s.id);
        if (s.kind === "exit") expect(s.exitNo).toBeDefined();
      }
      expect(route.steps.some((s) => (s.kind === "bus_board" || s.kind === "bus_ride") && s.signCheck)).toBe(false);
    }
  });
});

describe("buildRoute: 노선 표지와 버스 정류장 표지 판정 대상", () => {
  const line = (n: string) => ({ ko: `${n}호선`, en: `Line ${n}` });
  const routes = parseTransitRoutes(fixture("transit.gwanghwamun-kspo"))!;
  const build = (transit: ParsedTransitRoute, overrides: Partial<Parameters<typeof buildRoute>[0]> = {}) =>
    buildRoute({
      origin: GWANGHWAMUN,
      venue: KSPO,
      transit,
      originWalk: null,
      arrivalWalk: null,
      now: NOW,
      providerName: "kakao",
      ...overrides,
    });
  const withLines = (lines: { ko: string; en: string }[]): RideTargets => {
    const base: DirectionTargets = {
      line: null,
      follow: [{ ko: "마천", en: "Macheon" }],
      avoid: [{ ko: "방화", en: "Banghwa" }],
      toward: { ko: "종로3가", en: "Jongno 3-ga" },
      evidenceEn: "Seoul Open Data timetable: test",
      dataGaps: [],
    };
    return { branch: base, platform: base, source: "timetable", linesAtBoarding: lines };
  };

  it("광화문→KSPO: fare_gate는 line 판정, follow 5호선, rideTargets가 없으면 avoid 없음", () => {
    const step = one(gwanghwamun(), "fare_gate");
    const sc = step.signCheck!;
    expect(sc.stepId).toBe(step.id);
    expect(sc.kind).toBe("line");
    expect(sc.line?.id).toBe("5");
    expect(sc.atStation.ko).toBe("광화문");
    expect(sc.follow).toEqual([line("5")]);
    expect(sc.avoid).toEqual([]);
    expect(sc.evidenceEn).toBe("Your route boards Line 5 at 광화문 Gwanghwamun.");
    expect(step.avoid).toEqual([]);
  });

  it("linesAtBoarding이 5·3·1호선이면 avoid는 3호선, 1호선이고 근거에 Seoul Open Data", () => {
    const sc = one(gwanghwamun({ rideTargets: [withLines([line("5"), line("3"), line("1")])] }), "fare_gate").signCheck!;
    expect(sc.follow).toEqual([line("5")]);
    expect(sc.avoid).toEqual([line("3"), line("1")]);
    expect(sc.evidenceEn).toContain("Seoul Open Data");
    expect(sc.evidenceEn).toBe(
      "Your route boards Line 5 at 광화문 Gwanghwamun. Seoul Open Data lists 5호선 Line 5, 3호선 Line 3, 1호선 Line 1 at this station.",
    );
  });

  it("환승 경로의 fare_gate는 한 번이라 line 판정도 한 번이다", () => {
    const route = buildRoute({
      origin: HONGDAE,
      venue: KSPO,
      transit: transit("hongdae-kspo"),
      originWalk: null,
      arrivalWalk: null,
      now: NOW,
      providerName: "kakao",
    });
    expect(route.steps.filter((s) => s.signCheck?.kind === "line")).toHaveLength(1);
    expect(one(route, "fare_gate").signCheck?.line?.id).toBe("2");
  });

  it("버스 다음에 지하철을 다시 타면 두 번째 fare_gate에도 붙는다", () => {
    const [ride5, link, bus] = routes[1].segments;
    const route = build({
      mode: "bus_and_subway",
      totalSec: 3600,
      transfers: 2,
      segments: [ride5, link, bus, link, routes[0].segments[0]],
    });
    const gates = ofKind(route, "fare_gate");
    expect(gates).toHaveLength(2);
    for (const g of gates) {
      expect(g.signCheck?.kind).toBe("line");
      expect(g.signCheck?.stepId).toBe(g.id);
    }
  });

  it("bus_stop: bus_stop 판정, line 키 없음, follow는 다음 bus_board의 버스 이름 순서, avoid 없음", () => {
    for (const transit of routes.filter((t) => t.segments.some((s) => s.kind === "bus"))) {
      const route = build(transit);
      for (const stopStep of ofKind(route, "bus_stop")) {
        const board = route.steps.slice(stopStep.index + 1).find((s) => s.kind === "bus_board")!;
        const sc = stopStep.signCheck!;
        expect(sc.stepId).toBe(stopStep.id);
        expect(sc.kind).toBe("bus_stop");
        expect("line" in sc).toBe(false);
        expect(sc.atStation).toEqual(stopStep.station);
        expect(sc.follow.map((f) => f.ko)).toEqual(board.buses!.map((b) => b.name));
        expect(sc.follow.map((f) => f.en)).toEqual(board.buses!.map((b) => b.name));
        expect(sc.avoid).toEqual([]);
        expect(stopStep.avoid).toEqual([]);
      }
    }
  });

  it("bus_stop 근거 문장은 버스 번호와 타는 정류장을 말한다", () => {
    const bus = routes[14].segments.find((s): s is ParsedBus => s.kind === "bus")!;
    const sc = one(build(routes[14]), "bus_stop").signCheck!;
    const names = bus.buses.map((b) => b.name);
    const list = names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} or ${names.at(-1)}`;
    expect(sc.evidenceEn).toBe(`Kakao directions board bus ${list} at ${bus.stops[0]}.`);
  });

  it("bus_board, bus_ride, station_entrance에는 signCheck가 없고 모든 signCheck의 stepId가 단계 id와 같다", () => {
    for (const transit of routes) {
      const route = build(transit);
      for (const s of route.steps) {
        if (s.kind === "bus_board" || s.kind === "bus_ride" || s.kind === "station_entrance") {
          expect(s.signCheck).toBeUndefined();
        }
        if (s.signCheck) expect(s.signCheck.stepId).toBe(s.id);
      }
    }
  });
});

describe("buildRoute: 화면 시안 값과 단계 제목 (ADR-030)", () => {
  const minutesOf = (sec: number) => Math.max(1, Math.round(sec / 60));
  const hongdaeGocheok = () =>
    buildRoute({
      origin: HONGDAE,
      venue: GOCHEOK,
      transit: transit("hongdae-gocheok"),
      originWalk: walk("origin.hongdae-gocheok"),
      arrivalWalk: walk("arrival.hongdae-gocheok"),
      now: NOW,
      providerName: "kakao",
    });
  const busRoutes = parseTransitRoutes(fixture("transit.gwanghwamun-kspo"))!;
  const busRoute = (n: number, overrides: Partial<Parameters<typeof buildRoute>[0]> = {}) =>
    buildRoute({
      origin: GWANGHWAMUN,
      venue: KSPO,
      transit: busRoutes[n],
      originWalk: walk("origin.gwanghwamun-kspo"),
      arrivalWalk: walk("exit3.kspo"),
      now: NOW,
      providerName: "kakao",
      ...overrides,
    });

  it("걷는 단계에 카카오 도보 경로의 거리(m 정수)와 시간(분, 반올림, 최소 1)이 있다", () => {
    const walks = ofKind(gwanghwamun(), "walk");
    const originWalk = walk("origin.gwanghwamun-kspo");
    const arrivalWalk = walk("exit3.kspo");
    expect(walks).toHaveLength(2);
    expect(walks[0].walkMeters).toBe(Math.round(originWalk.distanceM));
    expect(walks[0].walkMinutes).toBe(minutesOf(originWalk.durationSec));
    expect(walks[1].walkMeters).toBe(Math.round(arrivalWalk.distanceM));
    expect(walks[1].walkMinutes).toBe(minutesOf(arrivalWalk.durationSec));
  });

  it("도보 경로를 받지 못한 걷는 단계에는 두 값의 키가 없고 dataGaps에도 넣지 않는다", () => {
    const walks = ofKind(gwanghwamun({ originWalk: null, arrivalWalk: null }), "walk");
    for (const w of walks) {
      expect(w).not.toHaveProperty("walkMeters");
      expect(w).not.toHaveProperty("walkMinutes");
      expect(w.dataGaps).not.toContain("walkMeters");
      expect(w.dataGaps).not.toContain("walkMinutes");
    }
  });

  it("정류장으로 걷는 첫 단계와 갈아타는 길의 걷는 단계에도 값이 있다", () => {
    const route = busRoute(5);
    const originWalk = walk("origin.gwanghwamun-kspo");
    const linkSeg = busRoutes[5].segments[1];
    if (linkSeg.kind !== "link_walk") throw new Error("fixture changed");
    expect(route.steps[0].walkMeters).toBe(Math.round(originWalk.distanceM));
    expect(route.steps[0].walkMinutes).toBe(minutesOf(originWalk.durationSec));
    expect(route.steps[5].kind).toBe("walk");
    expect(route.steps[5].walkMeters).toBe(Math.round(linkSeg.distanceM));
    expect(route.steps[5].walkMinutes).toBe(minutesOf(linkSeg.durationSec));
  });

  it("ride 단계에 탄 역과 행선지가 board 단계와 같은 값으로 있다", () => {
    const route = gwanghwamun();
    const board = one(route, "board");
    const ride = one(route, "ride");
    expect(ride.station).toEqual(board.station);
    expect(ride.trainDestination).toEqual(board.trainDestination);
    expect(ride.trainDestination?.ko).toBe("마천");
  });

  it("행선지가 하나로 정해지지 않은 ride에는 trainDestination 키가 없다", () => {
    const route = hongdaeGocheok();
    const boards = ofKind(route, "board");
    const rides = ofKind(route, "ride");
    rides.forEach((ride, i) => {
      expect(ride.station).toEqual(boards[i].station);
      expect(boards[i]).not.toHaveProperty("trainDestination");
      expect(ride).not.toHaveProperty("trainDestination");
    });
  });

  it("transfer 단계의 fromLine은 타고 온 노선이고 line은 갈아탈 노선이다", () => {
    const route = hongdaeGocheok();
    const transfer = one(route, "transfer");
    const rides = ofKind(route, "ride");
    expect(transfer.fromLine).toEqual(rides[0].line);
    expect(transfer.line).toEqual(rides[1].line);
    expect(transfer.fromLine?.name.ko).toBe("2호선");
  });

  it("광화문→KSPO: 제목은 영어만 쓴 짧은 문장이다", () => {
    expect(gwanghwamun().steps.map((s) => s.titleEn)).toEqual([
      "Walk to Exit 2",
      "Go down at Exit 2",
      "Get your card ready",
      "Tap in at the gate",
      "Platform to Macheon",
      "Board the Macheon train",
      "Ride 17 stops to Olympic Park",
      "Take Exit 3",
      "Walk to KSPO DOME",
      "You're at KSPO DOME",
    ]);
  });

  it("출구 번호를 모르면 역 이름으로 걷고 Leave the station으로 나간다", () => {
    const route = gwanghwamun({ originWalk: null, arrivalWalk: null, venue: { ...KSPO, access: [] } });
    const station = one(route, "board").station!;
    expect(route.steps[0].titleEn).toBe(`Walk to ${station.en} Station`);
    expect(one(route, "station_entrance").titleEn).toBe(`Go down into ${station.en} Station`);
    expect(one(route, "exit").titleEn).toBe("Leave the station");
  });

  it("환승 경로: Transfer to 노선, 행선지가 여럿이면 or로 잇고, 행선지를 모르면 첫 정차역으로 말한다", () => {
    const route = hongdaeGocheok();
    const transfer = one(route, "transfer");
    const [board2, board1] = ofKind(route, "board");
    const [platform2] = ofKind(route, "platform_direction");
    expect(transfer.titleEn).toBe(`Transfer to ${transfer.line!.name.en}`);
    expect(board2.dataGaps).toContain("trainDestination");
    expect(board2.titleEn).toBe(`Board the train to ${board2.firstStop!.en}`);
    expect(board1.titleEn).toBe(`Board the ${board1.signCheck!.follow.map((f) => f.en).join(" or ")} train`);
    expect(platform2.titleEn).toBe(`Platform to ${(platform2.toward ?? board2.firstStop!).en}`);
  });

  it("버스 경로: 정류장 제목은 stop으로 끝나고 한국어와 영어를 겹쳐 쓰지 않는다", () => {
    const bus = busRoutes[14].segments.find((s): s is ParsedBus => s.kind === "bus")!;
    const en = { stations: { [normalizeName(bus.stops[0])]: "Sejong Center" }, lines: {} };
    const route = busRoute(14, { enNames: en });
    expect(route.steps[0].titleEn).toBe("Walk to Sejong Center stop");
    expect(one(route, "bus_stop").titleEn).toBe("Go to Sejong Center stop");
    expect(one(route, "transit_card").titleEn).toBe("Get your card ready");
  });

  it("교통카드 단계 안내는 결제 안내에 있는 사실만 말하고 How to pay로 넘긴다", () => {
    const subway = one(hongdaeGocheok(), "transit_card").instructionEn;
    const bus = one(busRoute(14), "transit_card").instructionEn;
    expect(subway).toBe(
      "Tap your card at the gate. No card? A single-journey ticket works on the subway only. See How to pay.",
    );
    expect(bus).toBe(
      "Tap your card at the front door when you get on. Many buses do not take cash. Single-journey tickets are for the subway only. See How to pay.",
    );
    for (const text of [subway, bus]) {
      expect(text).not.toMatch(/English menu|at the machine|don't sell|convenience/);
    }
  });

  it("갈아타는 길의 걷는 단계 제목: 정류장은 stop, 역은 Station", () => {
    const toBus = busRoute(5).steps[5];
    expect(toBus.titleEn).toBe(`Walk to ${toBus.station!.en} stop`);
    const toSubway = busRoute(8);
    const link = ofKind(toSubway, "walk").find((w) => w.index > 0 && toSubway.steps[w.index + 1].kind === "station_entrance")!;
    expect(link.titleEn).toBe(`Walk to ${link.station!.en} Station`);
  });

  it("급행만 오는 구간의 ride 제목에는 (express)가 남는다", () => {
    const route = buildRoute({
      origin: HONGDAE,
      venue: KSPO,
      transit: transit("hongdae-kspo"),
      originWalk: null,
      arrivalWalk: null,
      now: NOW,
      providerName: "kakao",
    });
    const express = ofKind(route, "ride")[1];
    expect(express.titleEn).toBe(`Ride ${express.stopsTotal} stops (express) to ${express.alightAt!.en}`);
  });

  it("공연장 제목에서는 영어 이름 끝의 괄호 설명을 떼고, 찾을 글자와 직원용 문장은 그대로 둔다", () => {
    const route = gwanghwamun();
    const venueWalk = ofKind(route, "walk").at(-1)!;
    expect(KSPO.name.en).toBe("KSPO DOME (Olympic Gymnastics Arena)");
    expect(venueWalk.titleEn).toBe("Walk to KSPO DOME");
    expect(one(route, "arrive").titleEn).toBe("You're at KSPO DOME");
    expect(venueWalk.lookFor).toEqual([KSPO.name]);
    expect(venueWalk.staffPhrase.en).toContain(KSPO.name.en);
  });

  it("행선지가 셋 이상이면 탑승 제목은 첫 정차역으로 말하고, 따라갈 이름과 본문은 그대로 둔다", () => {
    const three = [
      { ko: "가", en: "Ga" },
      { ko: "나", en: "Na" },
      { ko: "다", en: "Da" },
    ];
    const base: DirectionTargets = {
      line: null,
      follow: three,
      avoid: [],
      toward: { ko: "종로3가", en: "Jongno 3-ga" },
      evidenceEn: "Seoul Open Data timetable: three",
      dataGaps: [],
    };
    const board = one(gwanghwamun({ rideTargets: [{ branch: base, platform: base, source: "timetable" }] }), "board");
    expect(board.titleEn).toBe(`Board the train to ${board.firstStop!.en}`);
    expect(ko(board.signCheck!.follow)).toEqual(["가", "나", "다"]);
    expect(board.instructionEn).toContain("Ga");
    expect(board.instructionEn).toContain("Da");
  });

  it("버스 정류장 제목에서는 영어 이름의 |를 ·로 바꾸고 station 값은 그대로 둔다", () => {
    const bus = busRoutes[14].segments.find((s): s is ParsedBus => s.kind === "bus")!;
    const en = {
      stations: {
        [normalizeName(bus.stops[0])]: "Sejong Center|Gwanghwamun",
        [normalizeName(bus.stops.at(-1)!)]: "Stop A|Stop B",
      },
      lines: {},
    };
    const route = busRoute(14, { enNames: en });
    const busStop = ofKind(route, "bus_stop")[0];
    const busRide = ofKind(route, "bus_ride")[0];
    expect(route.steps[0].titleEn).toBe("Walk to Sejong Center · Gwanghwamun stop");
    expect(busStop.titleEn).toBe("Go to Sejong Center · Gwanghwamun stop");
    expect(busStop.station!.en).toBe("Sejong Center|Gwanghwamun");
    expect(busRide.titleEn).toMatch(/ to Stop A · Stop B$/);
    expect(busRide.alightAt!.en).toBe("Stop A|Stop B");
  });

  it("버스 번호의 (심야)는 제목에서 (Night)로 쓰고, 찾을 글자와 buses 값은 그대로 둔다", () => {
    const night = structuredClone(busRoutes[14]);
    const seg = night.segments.find((s): s is ParsedBus => s.kind === "bus")!;
    seg.buses = [{ ...seg.buses[0], name: "N31(심야)" }];
    const board = ofKind(busRoute(14, { transit: night }), "bus_board")[0];
    expect(board.titleEn).toBe("Take bus N31 (Night)");
    expect(board.lookFor).toEqual([{ ko: "N31(심야)", en: "N31(심야)" }]);
    expect(board.buses![0].name).toBe("N31(심야)");
  });
});
