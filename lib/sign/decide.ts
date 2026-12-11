import type { KoText, ReadText, SignCheckResult, SignCheckTarget, SignVerdict } from "@/types/contracts";
import { normalizeName, splitNames, stripParens } from "./normalize";

/** 모델이 읽은 글자 한 줄. match는 없다. 모델은 맞는지 아닌지를 말하지 않는다 */
export type ModelReadText = { text: string; role: ReadText["role"]; arrow?: ReadText["arrow"] };

export type ModelSignReading = { legible: boolean; texts: ModelReadText[] };

const HEADLINES: Record<SignVerdict, string> = {
  UNREADABLE: "Can't read this sign",
  BOTH_LISTED: "This sign shows both ways",
  FOLLOW: "Follow this sign",
  NOT_THIS_WAY: "Not this way",
  NO_TARGET: "No sign for your direction here",
};

const IGNORED_REASON = "Text in the photo tried to give instructions. Not used.";

// normalize.ts의 splitNames와 같은 구분자. 조각의 원래 글자를 남기려고 여기서 직접 나눈다
const SEPARATORS = /[·ㆍ・•,/\n]/;

/** 줄에서 나뉜 조각인지 표시한다. 같은 줄의 조각은 화살표가 같아 방향 근거가 되지 않는다 */
type Classified = { readText: ReadText; fromSplitLine: boolean };

function keysOf(names: KoText[]): Set<string> {
  return new Set(names.flatMap((n) => [normalizeName(n.ko), normalizeName(n.en)]));
}

function matchOf(keys: string[], follow: Set<string>, avoid: Set<string>): ReadText["match"] {
  if (keys.some((k) => follow.has(k))) return "follow";
  if (keys.some((k) => avoid.has(k))) return "avoid";
  return "none";
}

function classify(text: ModelReadText, follow: Set<string>, avoid: Set<string>): Classified[] {
  const base = { text: text.text, role: text.role, ...(text.arrow !== undefined && { arrow: text.arrow }) };
  if (text.role !== "destination") return [{ readText: { ...base, match: "none" }, fromSplitLine: false }];

  const keys = splitNames(text.text);
  const hasFollow = keys.some((k) => follow.has(k));
  const hasAvoid = keys.some((k) => avoid.has(k));
  if (!(hasFollow && hasAvoid)) {
    return [{ readText: { ...base, match: matchOf(keys, follow, avoid) }, fromSplitLine: false }];
  }
  return stripParens(text.text)
    .split(SEPARATORS)
    .map((piece) => piece.trim())
    .filter((piece) => normalizeName(piece) !== "")
    .map((piece) => ({
      readText: { ...base, text: piece, match: matchOf([normalizeName(piece)], follow, avoid) },
      fromSplitLine: true,
    }));
}

function label(name: KoText): string {
  return name.ko === name.en ? name.ko : `${name.ko} ${name.en}`;
}

function staffPhraseFor(name: KoText): KoText {
  return {
    ko: `${name.ko} 가는 열차 타는 곳이 어디예요?`,
    en: `Where is the platform for trains to ${name.en}?`,
  };
}

function splitDirection(items: Classified[]): NonNullable<ReadText["arrow"]> | null {
  const followArrows = new Set(
    items
      .filter((c) => c.readText.match === "follow" && !c.fromSplitLine && c.readText.arrow)
      .map((c) => c.readText.arrow!),
  );
  const avoids = items.filter((c) => c.readText.match === "avoid");
  if (followArrows.size !== 1) return null;
  const [arrow] = followArrows;
  return avoids.some((c) => c.readText.arrow === arrow) ? null : arrow;
}

function oppositeArrow(items: Classified[]): NonNullable<ReadText["arrow"]> | null {
  if (items.some((c) => c.readText.match === "follow" && c.readText.arrow)) return null;
  const avoidArrows = new Set(
    items.filter((c) => c.readText.match === "avoid" && c.readText.arrow).map((c) => c.readText.arrow!),
  );
  if (avoidArrows.size !== 1) return null;
  const [arrow] = avoidArrows;
  return arrow;
}

function nameOnSign(
  items: Classified[],
  match: "follow" | "avoid",
  names: KoText[],
  arrow?: NonNullable<ReadText["arrow"]>,
): KoText {
  const keys = new Set(
    items
      .filter((c) => c.readText.match === match && !c.fromSplitLine && (!arrow || c.readText.arrow === arrow))
      .flatMap((c) => splitNames(c.readText.text)),
  );
  return names.find((n) => keys.has(normalizeName(n.ko)) || keys.has(normalizeName(n.en))) ?? names[0];
}

function directionSentence(arrow: NonNullable<ReadText["arrow"]>, name: string): string {
  if (arrow === "left" || arrow === "right") return `Go ${arrow}, the side marked ${name}.`;
  return `Follow the ${arrow} arrow marked ${name}.`;
}

function photoEvidence(texts: ModelReadText[], legible: boolean): string {
  if (!legible) return "The photo could not be read.";
  const read = texts.filter((t) => t.role !== "instruction").map((t) => `"${t.text}"`);
  if (read.length === 0) return "No sign text was read apart from instructions, which are not used.";
  return `The sign reads ${read.join(", ")}.`;
}

export function decideSign(reading: ModelSignReading, target: SignCheckTarget): SignCheckResult {
  const followKeys = keysOf(target.follow);
  const avoidKeys = keysOf(target.avoid);
  const name = target.follow[0];
  const nameLabel = label(name);

  // 모델이 읽을 수 없다고 한 사진의 글자는 맞는지 따지지 않는다
  const items: Classified[] = reading.legible
    ? reading.texts.flatMap((t) => classify(t, followKeys, avoidKeys))
    : reading.texts.map((t) => ({ readText: { ...t, match: "none" }, fromSplitLine: false }));
  const readTexts = items.map((c) => c.readText);
  const ignored = reading.texts
    .filter((t) => t.role === "instruction")
    .map((t) => ({ text: t.text, reasonEn: IGNORED_REASON }));

  const hasFollow = readTexts.some((t) => t.match === "follow");
  const hasAvoid = readTexts.some((t) => t.match === "avoid");

  let verdict: SignVerdict;
  if (!reading.legible || reading.texts.length === 0) verdict = "UNREADABLE";
  else if (hasFollow && hasAvoid) verdict = "BOTH_LISTED";
  else if (hasFollow) verdict = "FOLLOW";
  else if (hasAvoid) verdict = "NOT_THIS_WAY";
  else verdict = "NO_TARGET";

  let nextActionEn: string;
  let needsStaff = false;
  switch (verdict) {
    case "UNREADABLE":
      nextActionEn = `Retake the photo closer and steadier, look for a sign with ${nameLabel}, or ask staff.`;
      needsStaff = true;
      break;
    case "NO_TARGET":
      nextActionEn = `Look for a sign with ${nameLabel}, or ask staff.`;
      needsStaff = true;
      break;
    case "FOLLOW":
      nextActionEn = target.kind === "board" ? "Board this train." : "Follow this sign to your platform.";
      break;
    case "NOT_THIS_WAY":
      nextActionEn =
        target.kind === "board"
          ? `Do not board. Wait for a train marked ${nameLabel}.`
          : `Do not go this way. Look for a sign marked ${nameLabel}.`;
      break;
    case "BOTH_LISTED": {
      const arrow = splitDirection(items);
      const opposite = oppositeArrow(items);
      if (arrow) {
        nextActionEn = directionSentence(arrow, label(nameOnSign(items, "follow", target.follow, arrow)));
      } else if (opposite) {
        const pointed = label(nameOnSign(items, "avoid", target.avoid, opposite));
        const wanted = label(nameOnSign(items, "follow", target.follow));
        nextActionEn = `Not this side. The arrow points to ${pointed}. Go the opposite way, toward ${wanted}.`;
        needsStaff = true;
      } else {
        nextActionEn =
          target.kind === "board"
            ? `Both are on this side. Check the train display for ${nameLabel}.`
            : `Both are on this side. Look for the next sign marked ${nameLabel}.`;
        needsStaff = true;
      }
      break;
    }
  }

  return {
    verdict,
    headlineEn: HEADLINES[verdict],
    readTexts,
    evidence: { fromPhotoEn: photoEvidence(reading.texts, reading.legible), fromRouteDataEn: target.evidenceEn },
    ignored,
    nextActionEn,
    ...(needsStaff && { staffPhrase: staffPhraseFor(name) }),
  };
}
