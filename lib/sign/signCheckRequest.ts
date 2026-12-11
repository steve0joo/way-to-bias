import type { ImageInput, KoText, LineRef, SignCheckRequest, SignCheckTarget } from "@/types/contracts";

export const MAX_IMAGE_BASE64_LENGTH = 6_000_000;

const MEDIA_TYPES: readonly ImageInput["mediaType"][] = ["image/jpeg", "image/png", "image/webp"];
const TARGET_KINDS: readonly SignCheckTarget["kind"][] = [
  "platform_direction",
  "board",
  "exit",
  "transfer",
  "line",
  "bus_stop",
];

type Fields = Record<string, unknown>;

function isFields(value: unknown): value is Fields {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[]): value is T {
  return allowed.includes(value as T);
}

function parseKoText(value: unknown): KoText | null {
  if (!isFields(value) || !isString(value.ko) || !isString(value.en)) return null;
  return { ko: value.ko, en: value.en };
}

function parseKoTexts(value: unknown): KoText[] | null {
  if (!Array.isArray(value)) return null;
  const texts = value.map(parseKoText);
  return texts.every((t): t is KoText => t !== null) ? texts : null;
}

function parseLine(value: unknown): LineRef | null {
  if (!isFields(value) || !isString(value.id) || !isString(value.color)) return null;
  const name = parseKoText(value.name);
  return name && { id: value.id, name, color: value.color };
}

function parseTarget(value: unknown): SignCheckTarget | null {
  if (!isFields(value) || !isString(value.stepId) || !isString(value.evidenceEn)) return null;
  if (!oneOf(value.kind, TARGET_KINDS)) return null;
  const line = value.line === undefined && value.kind === "bus_stop" ? undefined : parseLine(value.line);
  const atStation = parseKoText(value.atStation);
  const follow = parseKoTexts(value.follow);
  const avoid = parseKoTexts(value.avoid);
  if (line === null || !atStation || !follow || follow.length === 0 || !avoid) return null;
  return {
    stepId: value.stepId,
    kind: value.kind,
    ...(line && { line }),
    atStation,
    follow,
    avoid,
    evidenceEn: value.evidenceEn,
  };
}

export function parseSignCheckRequest(body: unknown): SignCheckRequest | null {
  if (!isFields(body)) return null;
  const { imageBase64, mediaType } = body;
  if (!isString(imageBase64) || imageBase64 === "" || imageBase64.length > MAX_IMAGE_BASE64_LENGTH) return null;
  if (!oneOf(mediaType, MEDIA_TYPES)) return null;
  const target = parseTarget(body.target);
  return target && { imageBase64, mediaType, target };
}

export function signCheckStaffPhrase(target: SignCheckTarget): KoText {
  const destination = target.follow[0];
  if (destination && target.kind === "exit") {
    return { ko: `${destination.ko}가 어디예요?`, en: `Where is ${destination.en}?` };
  }
  if (destination && target.kind === "transfer") {
    return { ko: `${destination.ko} 갈아타는 곳이 어디예요?`, en: `Where do I transfer to ${destination.en}?` };
  }
  if (destination && target.kind === "bus_stop") {
    return { ko: `${destination.ko}번 버스 타는 정류장이 어디예요?`, en: `Where is the stop for bus ${destination.en}?` };
  }
  if (destination && target.kind === "line") {
    return { ko: `${destination.ko} 타는 곳이 어디예요?`, en: `Where is the ${destination.en} platform?` };
  }
  if (destination) {
    return {
      ko: `${destination.ko} 가는 열차 타는 곳이 어디예요?`,
      en: `Where is the platform for trains to ${destination.en}?`,
    };
  }
  if (!target.line) {
    return { ko: `${target.atStation.ko}에서 타는 곳이 어디예요?`, en: `Where do I board at ${target.atStation.en}?` };
  }
  return { ko: `${target.line.name.ko} 타는 곳이 어디예요?`, en: `Where is the ${target.line.name.en} platform?` };
}
