import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import seoul from "@/data/lines/seoul.json";
import { stripParens } from "@/lib/sign/normalize";
import { branchTargets, lineRef, platformTargets, stationText } from "./direction";

const kos = (texts: { ko: string }[]) => texts.map((t) => t.ko);

type KakaoStep = {
  properties: { type?: string; vehicles?: { name: string }[]; stops?: { name: string }[] };
};
type KakaoTransit = { routes: { steps: KakaoStep[] }[] };

function fixture(name: string): KakaoTransit {
  return JSON.parse(readFileSync(join(process.cwd(), "tests/fixtures/kakao", name), "utf8"));
}

function subwayStops(route: { steps: KakaoStep[] }, lineName: string): string[][] {
  return route.steps
    .filter((s) => s.properties.type === "SUBWAY" && s.properties.vehicles?.some((v) => v.name === lineName))
    .map((s) => (s.properties.stops ?? []).map((stop) => stripParens(stop.name)));
}

function run(id: string): string[] {
  for (const line of seoul.lines) {
    const found = line.runs.find((r) => r.id === id);
    if (found) return found.stations;
  }
  throw new Error(`run ${id} not found`);
}

function isSubsequence(sub: string[], seq: string[]): boolean {
  let i = 0;
  for (const s of seq) if (i < sub.length && s === sub[i]) i++;
  return i === sub.length;
}

describe("branchTargets", () => {
  it("광화문 → 올림픽공원은 마천행만 따른다", () => {
    const t = branchTargets("5호선", "광화문", "올림픽공원");
    expect(t.line).toEqual(lineRef("5호선"));
    expect(kos(t.follow)).toEqual(["마천"]);
    expect(kos(t.avoid)).toEqual(["하남검단산", "방화"]);
    expect(t.toward).toEqual({ ko: "종로3가", en: "Jongno 3-ga" });
    expect(t.dataGaps).toEqual([]);
    expect(t.follow[0]).toEqual({ ko: "마천", en: "Macheon" });
    expect(t.evidenceEn).toContain("강동 Gangdong");
    expect(t.evidenceEn).toContain("마천 Macheon");
  });

  it("광화문 → 길동은 하남검단산행만 따른다", () => {
    const t = branchTargets("5호선", "광화문", "길동");
    expect(kos(t.follow)).toEqual(["하남검단산"]);
    expect(kos(t.avoid)).toEqual(["마천", "방화"]);
    expect(t.evidenceEn).toContain("강동 Gangdong");
  });

  it("갈림 전 역(천호)은 두 갈래 모두 따른다", () => {
    const t = branchTargets("5호선", "광화문", "천호");
    expect(kos(t.follow)).toEqual(["마천", "하남검단산"]);
    expect(kos(t.avoid)).toEqual(["방화"]);
  });

  it("반대 방향(올림픽공원 → 광화문)", () => {
    const t = branchTargets("5호선", "올림픽공원", "광화문");
    expect(kos(t.follow)).toEqual(["방화"]);
    expect(kos(t.avoid)).toEqual(["마천"]);
    expect(t.toward?.ko).toBe("둔촌동");
  });

  it("1호선 신도림 → 구일은 경인선 종착을 따르고 경부선 종착을 피한다", () => {
    const t = branchTargets("1호선", "신도림", "구일");
    expect(kos(t.follow)).toEqual(["인천", "동인천"]);
    const avoid = kos(t.avoid);
    expect(avoid).toEqual(expect.arrayContaining(["신창", "광명", "소요산"]));
    expect(avoid).not.toContain("인천");
    expect(new Set(avoid).size).toBe(avoid.length);
    expect(t.evidenceEn).toContain("구로 Guro");
  });

  it("카카오 원문 역 이름(괄호 부기)도 맞춘다", () => {
    expect(branchTargets("5호선", "광화문(세종문화회관)", "올림픽공원(한국체대)")).toEqual(
      branchTargets("5호선", "광화문", "올림픽공원"),
    );
  });

  it("데이터에 없는 노선은 다음 역만 따르고 dataGaps에 남긴다", () => {
    const t = branchTargets("경의중앙선", "홍대입구", "용산", "서강대");
    expect(t.line).toBeNull();
    expect(kos(t.follow)).toEqual(["서강대"]);
    expect(t.avoid).toEqual([]);
    expect(t.dataGaps).toContain("trainDestination");
  });

  it("runs가 빈 노선은 LineRef는 주고 행선지는 짐작하지 않는다", () => {
    const t = branchTargets("2호선", "홍대입구", "신도림", "합정");
    expect(t.line).toEqual({ id: "2", name: { ko: "2호선", en: "Line 2" }, color: "#00A84D" });
    expect(kos(t.follow)).toEqual(["합정"]);
    expect(t.avoid).toEqual([]);
    expect(t.dataGaps).toContain("trainDestination");
  });

  it("다음 역도 모르면 follow가 비어 있다", () => {
    const t = branchTargets("5호선", "광화문", "없는역");
    expect(t.follow).toEqual([]);
    expect(t.avoid).toEqual([]);
    expect(t.toward).toBeNull();
    expect(t.dataGaps).toContain("trainDestination");
  });

  it("9호선 당산 → 올림픽공원", () => {
    const t = branchTargets("9호선", "당산", "올림픽공원");
    expect(kos(t.follow)).toEqual(["중앙보훈병원"]);
    expect(kos(t.avoid)).toEqual(["개화", "김포공항"]);
    expect(t.toward?.ko).toBe("국회의사당");
    expect(t.dataGaps).toEqual([]);
  });

  it("9호선 노량진 → 올림픽공원(한국체대)", () => {
    expect(kos(branchTargets("9호선", "노량진", "올림픽공원(한국체대)").follow)).toEqual(["중앙보훈병원"]);
  });
});

describe("platformTargets", () => {
  it("광화문 5호선 승강장: 같은 방향 행선지 전부와 다음 역이 follow (목업 s04)", () => {
    const t = platformTargets("5호선", "광화문", "올림픽공원");
    expect(kos(t.follow)).toEqual(["마천", "하남검단산", "종로3가"]);
    expect(kos(t.avoid)).toEqual(["방화", "서대문"]);
    expect(t.follow[2]).toEqual({ ko: "종로3가", en: "Jongno 3-ga" });
    expect(t.avoid[1]).toEqual({ ko: "서대문", en: "Seodaemun" });
    expect(t.toward?.ko).toBe("종로3가");
    expect(t.evidenceEn).toContain("종로3가 Jongno 3-ga");
  });

  it("목업 경로의 signCheck와 같다", () => {
    const mock = JSON.parse(readFileSync(join(process.cwd(), "mocks/route.gwanghwamun-kspo.json"), "utf8"));
    const platform = mock.steps.find((s: { kind: string }) => s.kind === "platform_direction").signCheck;
    const board = mock.steps.find((s: { kind: string }) => s.kind === "board").signCheck;
    const p = platformTargets("5호선", "광화문", "올림픽공원");
    const b = branchTargets("5호선", "광화문", "올림픽공원");
    expect(p.follow).toEqual(platform.follow);
    expect(p.avoid).toEqual(platform.avoid);
    expect(p.line).toEqual(platform.line);
    expect(b.follow).toEqual(board.follow);
    expect(b.avoid).toEqual(board.avoid);
  });

  it("데이터가 없으면 branchTargets의 대체 규칙과 같다", () => {
    expect(platformTargets("경의중앙선", "홍대입구", "용산", "서강대")).toEqual(
      branchTargets("경의중앙선", "홍대입구", "용산", "서강대"),
    );
  });
});

describe("lineRef, stationText", () => {
  it("lineRef", () => {
    expect(lineRef("5호선")).toEqual({ id: "5", name: { ko: "5호선", en: "Line 5" }, color: "#996CAC" });
    expect(lineRef("없는선")).toBeNull();
  });

  it("stationText", () => {
    expect(stationText("광화문(세종문화회관)")).toEqual({ ko: "광화문", en: "Gwanghwamun" });
    expect(stationText("가나다")).toEqual({ ko: "가나다", en: "가나다" });
  });
});

describe("data/lines/seoul.json", () => {
  it("1~9호선 이름과 색이 있다", () => {
    expect(seoul.lines.map((l) => l.id)).toEqual(["1", "2", "3", "4", "5", "6", "7", "8", "9"]);
    for (const l of seoul.lines) {
      expect(l.name.ko).toBe(`${l.id}호선`);
      expect(l.name.en).toBe(`Line ${l.id}`);
      expect(l.color).toMatch(/^#[0-9A-F]{6}$/);
    }
  });

  it("runs는 1·5·9호선에만 있다", () => {
    const withRuns = seoul.lines.filter((l) => l.runs.length > 0).map((l) => l.id);
    expect(withRuns).toEqual(["1", "5", "9"]);
  });

  it("5-macheon의 광화문~올림픽공원 구간이 카카오 픽스처 순서와 같다", () => {
    const stops = subwayStops(fixture("transit.gwanghwamun-kspo.json").routes[0], "5호선")[0];
    const stations = run("5-macheon");
    const start = stations.indexOf("광화문");
    expect(stations.slice(start, start + stops.length)).toEqual(stops);
  });

  it("9-main은 홍대입구→KSPO 픽스처의 9호선 정차역 순서를 지킨다", () => {
    const stations = run("9-main");
    const all = fixture("transit.hongdae-kspo.json").routes.flatMap((r) => subwayStops(r, "9호선"));
    expect(all.length).toBeGreaterThan(0);
    for (const stops of all) expect(isSubsequence(stops, stations)).toBe(true);
    const local = all.filter((s) => s.length === 24);
    expect(local.length).toBeGreaterThan(0);
    const start = stations.indexOf("당산");
    for (const stops of local) expect(stations.slice(start, start + 24)).toEqual(stops);
    expect(stations[start + 23]).toBe("올림픽공원");
  });

  it("runs와 terminals의 모든 역이 stationEn에 있다", () => {
    const en = seoul.stationEn as Record<string, string>;
    for (const line of seoul.lines) {
      for (const r of line.runs) {
        for (const name of [...r.stations, ...r.startTerminals, ...r.endTerminals]) {
          expect(en[name], `${r.id}: ${name}`).toBeTruthy();
        }
      }
    }
  });

  it("프리셋 5곳에서 두 공연장까지 가는 경로의 역은 모두 영문 이름이 있다", () => {
    // 2026-12-11에 카카오가 준 경로 10개에 나온 역 중 runs에 없는 것 (2·4호선, 신분당선)
    const presetRouteStations = [
      "홍대입구", "합정", "문래", "대림", "구로디지털단지", "신대방", "신림", "봉천", "서울대입구",
      "낙성대", "사당", "방배", "서초", "교대", "강남", "명동", "충무로", "회현",
    ];
    for (const name of presetRouteStations) {
      const text = stationText(name);
      expect(text.en, name).not.toBe(text.ko);
      expect(text.en, name).toMatch(/^[\x20-\x7E]+$/);
    }
    expect(stationText("홍대입구").en).toBe("Hongik University");
    expect(stationText("명동").en).toBe("Myeong-dong");
    expect(stationText("강남").en).toBe("Gangnam");
  });

  it("1호선 run의 출처에 종착역 목록 미검증을 적었다", () => {
    for (const r of seoul.lines.find((l) => l.id === "1")!.runs) {
      expect(r.source.label).toContain("종착역 목록 미검증");
    }
  });
});
