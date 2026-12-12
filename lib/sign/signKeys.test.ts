import { describe, expect, it } from "vitest";
import { busNumbers, exitNumbers, lineKeys } from "./signKeys";

describe("exitNumbers", () => {
  it.each([
    ["3", ["3"]],
    ["3 4", ["3", "4"]],
    ["3·4", ["3", "4"]],
    ["3, 4", ["3", "4"]],
    ["3-1", ["3-1"]],
    ["13", ["13"]],
    ["3번 출구", ["3"]],
    ["Exit 3", ["3"]],
    ["1~4", ["1", "2", "3", "4"]],
    ["1~30", ["1", "30"]],
    ["나가는 곳", []],
    ["3 3", ["3"]],
  ])("%s → %j", (text, expected) => {
    expect(exitNumbers(text)).toEqual(expected);
  });

  it("3은 13이나 3-1과 다르다", () => {
    expect(exitNumbers("13")).not.toContain("3");
    expect(exitNumbers("3-1")).not.toContain("3");
  });
});

describe("lineKeys", () => {
  it.each([
    ["5호선", "other", ["5"]],
    ["Line 5", "other", ["5"]],
    ["line5", "other", ["5"]],
    ["2·5호선", "other", ["2", "5"]],
    ["2, 5호선", "line", ["2", "5"]],
    ["5호선 갈아타는 곳", "other", ["5"]],
    ["5", "line", ["5"]],
    ["5", "other", []],
    ["5", "exit", []],
    ["경의중앙선", "line", ["경의중앙선"]],
    ["공항철도", "line", ["공항철도"]],
    ["경의중앙선", "destination", []],
    ["갈아타는 곳", "other", []],
    ["5호선 / Line 5", "line", ["5"]],
  ] as const)("%s (%s) → %j", (text, role, expected) => {
    expect(lineKeys(text, role)).toEqual(expected);
  });
});

describe("busNumbers", () => {
  it.each([
    ["3413", ["3413"]],
    ["3413 3323", ["3413", "3323"]],
    ["N31(심야)", ["n31"]],
    ["급행370", ["급행370"]],
    ["3413·3323", ["3413", "3323"]],
    ["3413, 3323/3412", ["3413", "3323", "3412"]],
    ["", []],
  ])("%s → %j", (text, expected) => {
    expect(busNumbers(text)).toEqual(expected);
  });

  it("341은 3412와 다르다", () => {
    expect(busNumbers("3412")).not.toContain("341");
    expect(busNumbers("341")).not.toContain("3412");
  });
});
