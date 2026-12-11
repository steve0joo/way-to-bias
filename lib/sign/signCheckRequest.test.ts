import { describe, expect, it } from "vitest";
import route from "@/mocks/route.gwanghwamun-kspo.json";
import type { SignCheckTarget } from "@/types/contracts";
import { MAX_IMAGE_BASE64_LENGTH, parseSignCheckRequest, signCheckStaffPhrase } from "./signCheckRequest";

const boardTarget = route.steps.find((s) => s.kind === "board")!.signCheck as SignCheckTarget;

function validBody(): Record<string, unknown> {
  return { imageBase64: "aGVsbG8=", mediaType: "image/jpeg", target: structuredClone(boardTarget) };
}

describe("parseSignCheckRequest", () => {
  it("returns the same values for a valid body", () => {
    expect(parseSignCheckRequest(validBody())).toEqual(validBody());
  });

  it("rejects a target with nothing to follow", () => {
    const body = validBody();
    (body.target as { follow: unknown[] }).follow = [];
    expect(parseSignCheckRequest(body)).toBeNull();
  });

  it("accepts an image at the length limit", () => {
    const body = { ...validBody(), imageBase64: "a".repeat(MAX_IMAGE_BASE64_LENGTH) };
    expect(parseSignCheckRequest(body)?.imageBase64.length).toBe(MAX_IMAGE_BASE64_LENGTH);
  });

  it("drops fields that are not in the contract", () => {
    const body = validBody();
    body.extra = "x";
    (body.target as Record<string, unknown>).verdict = "FOLLOW";
    (body.target as { line: Record<string, unknown> }).line.extra = 1;
    (body.target as { follow: Record<string, unknown>[] }).follow[0].note = "x";
    expect(parseSignCheckRequest(body)).toEqual(validBody());
  });

  it.each([
    ["missing image", (b: Record<string, unknown>) => delete b.imageBase64],
    ["empty image", (b: Record<string, unknown>) => (b.imageBase64 = "")],
    ["image over the limit", (b: Record<string, unknown>) => (b.imageBase64 = "a".repeat(MAX_IMAGE_BASE64_LENGTH + 1))],
    ["gif media type", (b: Record<string, unknown>) => (b.mediaType = "image/gif")],
    ["missing target", (b: Record<string, unknown>) => delete b.target],
    ["ride kind", (b: Record<string, unknown>) => ((b.target as Record<string, unknown>).kind = "ride")],
    ["follow not an array", (b: Record<string, unknown>) => ((b.target as Record<string, unknown>).follow = "마천")],
    ["avoid item without en", (b: Record<string, unknown>) => ((b.target as Record<string, unknown>).avoid = [{ ko: "방화" }])],
    ["line without color", (b: Record<string, unknown>) => delete (b.target as { line: Record<string, unknown> }).line.color],
    ["atStation not KoText", (b: Record<string, unknown>) => ((b.target as Record<string, unknown>).atStation = "광화문")],
    ["evidenceEn missing", (b: Record<string, unknown>) => delete (b.target as Record<string, unknown>).evidenceEn],
    ["stepId not a string", (b: Record<string, unknown>) => ((b.target as Record<string, unknown>).stepId = 5)],
  ])("returns null for %s", (_name, mutate) => {
    const body = validBody();
    mutate(body);
    expect(parseSignCheckRequest(body)).toBeNull();
  });

  it.each([null, "body", [validBody()], 3])("returns null for a non-object body %#", (body) => {
    expect(parseSignCheckRequest(body)).toBeNull();
  });
});

describe("signCheckStaffPhrase", () => {
  it("asks for the platform toward the first follow name", () => {
    expect(signCheckStaffPhrase(boardTarget)).toEqual({
      ko: "마천 가는 열차 타는 곳이 어디예요?",
      en: "Where is the platform for trains to Macheon?",
    });
  });

  it("asks for the line platform when there is nothing to follow", () => {
    expect(signCheckStaffPhrase({ ...boardTarget, follow: [] })).toEqual({
      ko: "5호선 타는 곳이 어디예요?",
      en: "Where is the Line 5 platform?",
    });
  });

  it("falls back to the stop name when the target has no line", () => {
    expect(signCheckStaffPhrase({ ...boardTarget, line: undefined, follow: [] })).toEqual({
      ko: "광화문에서 타는 곳이 어디예요?",
      en: "Where do I board at Gwanghwamun?",
    });
  });
});
