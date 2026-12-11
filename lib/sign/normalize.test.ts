import { describe, expect, it } from "vitest";
import { normalizeName, splitNames, stripParens } from "./normalize";

describe("normalizeName", () => {
  it.each([
    ["광화문(세종문화회관)", "광화문"],
    ["마천행", "마천"],
    ["Macheon", "macheon"],
    ["올림픽공원역", "올림픽공원"],
    ["Hanam Geomdansan", "hanamgeomdansan"],
    ["종로3가 방면", "종로3가"],
    ["마천역 방면", "마천"],
    ["광화문（세종문화회관）", "광화문"],
    ["하남검단산·마천", "하남검단산마천"],
    ["역", "역"],
    ["", ""],
  ])("%s → %s", (input, expected) => {
    expect(normalizeName(input)).toBe(expected);
  });
});

describe("splitNames", () => {
  it.each<[string, string[]]>([
    ["하남검단산·마천 방면", ["하남검단산", "마천"]],
    ["마천", ["마천"]],
    ["", []],
    ["하남검단산ㆍ마천행", ["하남검단산", "마천"]],
    ["Hanam Geomdansan / Macheon", ["hanamgeomdansan", "macheon"]],
    ["방화, 서대문 방면", ["방화", "서대문"]],
    ["마천\n종로3가 방면", ["마천", "종로3가"]],
    ["광화문(세종문화회관·정부청사) 방면", ["광화문"]],
  ])("%j → %j", (input, expected) => {
    expect(splitNames(input)).toEqual(expected);
  });
});

describe("stripParens", () => {
  it.each([
    ["동대문역사문화공원(DDP)", "동대문역사문화공원"],
    ["광화문(세종문화회관)", "광화문"],
    ["올림픽공원（한국체대）", "올림픽공원"],
    ["마천", "마천"],
  ])("%s → %s", (input, expected) => {
    expect(stripParens(input)).toBe(expected);
  });
});
