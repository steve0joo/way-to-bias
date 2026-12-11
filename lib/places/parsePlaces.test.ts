import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parsePlaces } from "./parsePlaces";

function fixture(name: string): unknown {
  return JSON.parse(readFileSync(join(process.cwd(), "tests/fixtures/kakao", name), "utf8"));
}

const doc = (id: string, name: string, x: string, y: string) => ({ id, place_name: name, x, y });

describe("parsePlaces", () => {
  it("카카오 키워드 검색 응답을 Place 목록으로 바꾼다", () => {
    const result = parsePlaces("Gwanghwamun", fixture("keyword.gwanghwamun.json"));

    expect(result.query).toBe("Gwanghwamun");
    expect(result.places[0]).toEqual({
      id: "kakao-8193961",
      label: "광화문광장",
      labelKo: "광화문광장",
      location: { lat: 37.572602860810186, lng: 126.97691639601517 },
    });
    expect(result.places.map((p) => p.labelKo)).toContain("광화문");
  });

  it("x는 경도, y는 위도로 읽고 숫자로 바꾼다", () => {
    const { places } = parsePlaces("q", { documents: [doc("1", "명동역", "126.9863", "37.5609")] });
    expect(places[0].location).toEqual({ lat: 37.5609, lng: 126.9863 });
  });

  it("5개까지만 돌려주고 카카오가 준 순서를 지킨다", () => {
    const documents = Array.from({ length: 8 }, (_, i) => doc(String(i), `장소${i}`, "127.0", "37.5"));
    const { places } = parsePlaces("q", { documents });
    expect(places.map((p) => p.labelKo)).toEqual(["장소0", "장소1", "장소2", "장소3", "장소4"]);
  });

  it("이름이 없거나 좌표가 숫자가 아닌 항목은 건너뛴다", () => {
    const documents = [
      doc("1", "", "127.0", "37.5"),
      doc("2", "좌표 없음", "", "37.5"),
      doc("3", "좌표 깨짐", "abc", "37.5"),
      { id: "4", place_name: "필드 없음" },
      null,
      doc("5", "정상", "127.0", "37.5"),
    ];
    const { places } = parsePlaces("q", { documents });
    expect(places.map((p) => p.id)).toEqual(["kakao-5"]);
  });

  describe("영어 응답", () => {
    type Doc = Record<string, unknown> & { id: string; place_name: string };
    const ko = fixture("keyword.gwanghwamun.json") as { documents: Doc[] };
    const koDocs = ko.documents.slice(0, 5);
    const enName = (d: Doc) => `EN ${d.id}`;
    const enDocs = () => koDocs.map((d) => ({ ...d, place_name: enName(d) }));

    it("id가 같은 영어 항목의 이름을 label에, 한국어 이름을 labelKo에 넣는다", () => {
      const base = parsePlaces("q", ko);
      const { places } = parsePlaces("q", ko, { documents: enDocs() });

      expect(places.map((p) => p.label)).toEqual(koDocs.map(enName));
      expect(places.map((p) => p.labelKo)).toEqual(base.places.map((p) => p.labelKo));
      expect(places.map((p) => [p.id, p.location])).toEqual(base.places.map((p) => [p.id, p.location]));
    });

    it("영어 응답에 id가 없는 항목만 label이 한국어다", () => {
      const { places } = parsePlaces("q", ko, { documents: enDocs().slice(1) });

      expect(places[0].label).toBe(koDocs[0].place_name);
      expect(places.slice(1).map((p) => p.label)).toEqual(koDocs.slice(1).map(enName));
    });

    it("영어 이름이 빈 문자열이면 한국어 이름을 쓴다", () => {
      const documents = enDocs();
      documents[0].place_name = "";
      const { places } = parsePlaces("q", ko, { documents });
      expect(places[0].label).toBe(koDocs[0].place_name);
    });

    it("영어 응답의 순서가 달라도 id로 짝지어 결과가 같다", () => {
      const inOrder = parsePlaces("q", ko, { documents: enDocs() });
      const reversed = parsePlaces("q", ko, { documents: enDocs().reverse() });
      expect(reversed).toEqual(inOrder);
    });

    it("영어 응답이 없거나 모양이 다르면 label이 모두 한국어다", () => {
      for (const rawEn of [undefined, null, {}, { documents: "x" }]) {
        const { places } = parsePlaces("q", ko, rawEn);
        expect(places.map((p) => p.label)).toEqual(places.map((p) => p.labelKo));
      }
    });
  });

  it("결과가 없거나 응답 모양이 다르면 빈 목록이다", () => {
    expect(parsePlaces("q", { documents: [] }).places).toEqual([]);
    expect(parsePlaces("q", {}).places).toEqual([]);
    expect(parsePlaces("q", null).places).toEqual([]);
    expect(parsePlaces("q", "oops").places).toEqual([]);
  });
});
