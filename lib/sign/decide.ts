import type { KoText, ReadText, SignCheckResult, SignCheckTarget, SignVerdict } from "@/types/contracts";
import { normalizeName, splitNames, stripParens } from "./normalize";
import { signCheckStaffPhrase } from "./signCheckRequest";
import { busNumbers, exitNumbers, hasLineMark, lineKeys } from "./signKeys";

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

const SEPARATORS = /[·ㆍ・•,/\n]/;

type Classified = { readText: ReadText; fromSplitLine: boolean };

type KeyReader = {
  keysOfText(text: ModelReadText): string[] | null;
  keysOfPiece(piece: string): string[];
  keysOfName(name: KoText): string[];
};

const DESTINATION_KEYS: KeyReader = {
  keysOfText: (text) => (text.role === "destination" ? splitNames(text.text) : null),
  keysOfPiece: (piece) => [normalizeName(piece)],
  keysOfName: (name) => [normalizeName(name.ko), normalizeName(name.en)],
};

const EXIT_MARK = /\d+\s*번\s*출구|exit\s*\d+/i;

const EXIT_KEYS: KeyReader = {
  keysOfText: (text) =>
    text.role === "exit" || (text.role !== "instruction" && EXIT_MARK.test(text.text)) ? exitNumbers(text.text) : null,
  keysOfPiece: exitNumbers,
  keysOfName: (name) => exitNumbers(name.ko),
};

const LINE_KEYS: KeyReader = {
  keysOfText: (text) =>
    text.role === "line" || (text.role !== "instruction" && hasLineMark(text.text))
      ? lineKeys(text.text, text.role)
      : null,
  keysOfPiece: (piece) => lineKeys(piece, "line"),
  keysOfName: (name) => [...lineKeys(name.ko, "line"), ...lineKeys(name.en, "line")],
};

const stopNameKey = (text: string) => normalizeName(text).replace(/[.|]/g, "");

const BUS_KEYS: KeyReader = {
  keysOfText: (text) => {
    if (text.role === "line") return busNumbers(text.text);
    if (text.role === "other") return [...busNumbers(text.text), stopNameKey(text.text)];
    if (text.role === "destination") return [stopNameKey(text.text)];
    return null;
  },
  keysOfPiece: (piece) => [...busNumbers(piece), stopNameKey(piece)],
  keysOfName: (name) => busNumbers(name.ko),
};

function stopNameKeys(target: SignCheckTarget): string[] {
  return [stopNameKey(target.atStation.ko), stopNameKey(target.atStation.en)].filter((key) => key !== "");
}

function keyReaderFor(kind: SignCheckTarget["kind"]): KeyReader {
  if (kind === "exit") return EXIT_KEYS;
  if (kind === "bus_stop") return BUS_KEYS;
  if (kind === "transfer" || kind === "line") return LINE_KEYS;
  return DESTINATION_KEYS;
}

function keysOf(names: KoText[], reader: KeyReader): Set<string> {
  return new Set(names.flatMap(reader.keysOfName));
}

function matchOf(keys: string[], follow: Set<string>, avoid: Set<string>): ReadText["match"] {
  if (keys.some((k) => follow.has(k))) return "follow";
  if (keys.some((k) => avoid.has(k))) return "avoid";
  return "none";
}

function classify(text: ModelReadText, follow: Set<string>, avoid: Set<string>, reader: KeyReader): Classified[] {
  const base = { text: text.text, role: text.role, ...(text.arrow !== undefined && { arrow: text.arrow }) };
  const keys = reader.keysOfText(text);
  if (keys === null) return [{ readText: { ...base, match: "none" }, fromSplitLine: false }];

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
      readText: { ...base, text: piece, match: matchOf(reader.keysOfPiece(piece), follow, avoid) },
      fromSplitLine: true,
    }));
}

function label(name: KoText): string {
  return name.ko === name.en ? name.ko : `${name.ko} ${name.en}`;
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

type NextAction = { nextActionEn: string; needsStaff: boolean };

function junctionAction(verdict: SignVerdict, items: Classified[], target: SignCheckTarget): NextAction {
  const nameLabel = label(target.follow[0]);
  switch (verdict) {
    case "UNREADABLE":
      return {
        nextActionEn: `Retake the photo closer and steadier, look for a sign with ${nameLabel}, or ask staff.`,
        needsStaff: true,
      };
    case "NO_TARGET":
      return { nextActionEn: `Look for a sign with ${nameLabel}, or ask staff.`, needsStaff: true };
    case "FOLLOW":
      return {
        nextActionEn: target.kind === "board" ? "Board this train." : "Follow this sign to your platform.",
        needsStaff: false,
      };
    case "NOT_THIS_WAY":
      return {
        nextActionEn:
          target.kind === "board"
            ? `Do not board. Wait for a train marked ${nameLabel}.`
            : `Do not go this way. Look for a sign marked ${nameLabel}.`,
        needsStaff: false,
      };
    case "BOTH_LISTED": {
      const arrow = splitDirection(items);
      const opposite = oppositeArrow(items);
      if (arrow) {
        return {
          nextActionEn: directionSentence(arrow, label(nameOnSign(items, "follow", target.follow, arrow))),
          needsStaff: false,
        };
      }
      if (opposite) {
        const pointed = label(nameOnSign(items, "avoid", target.avoid, opposite));
        const wanted = label(nameOnSign(items, "follow", target.follow));
        return {
          nextActionEn: `Not this side. The arrow points to ${pointed}. Go the opposite way, toward ${wanted}.`,
          needsStaff: true,
        };
      }
      return {
        nextActionEn:
          target.kind === "board"
            ? `Both are on this side. Check the train display for ${nameLabel}.`
            : `Both are on this side. Look for the next sign marked ${nameLabel}.`,
        needsStaff: true,
      };
    }
  }
}

function foundFollowName(
  items: Classified[],
  target: SignCheckTarget,
  reader: KeyReader,
  arrow?: NonNullable<ReadText["arrow"]>,
): KoText {
  const keys = new Set(
    items
      .filter((c) => c.readText.match === "follow" && (!arrow || c.readText.arrow === arrow))
      .flatMap((c) => reader.keysOfPiece(c.readText.text)),
  );
  return target.follow.find((n) => reader.keysOfName(n).some((k) => keys.has(k))) ?? target.follow[0];
}

function followArrow(items: Classified[]): NonNullable<ReadText["arrow"]> | null {
  const arrows = new Set(
    items.filter((c) => c.readText.match === "follow" && c.readText.arrow).map((c) => c.readText.arrow!),
  );
  if (arrows.size !== 1) return null;
  const [arrow] = arrows;
  return arrow;
}

function markerAction(verdict: SignVerdict, items: Classified[], target: SignCheckTarget): NextAction {
  const reader = keyReaderFor(target.kind);
  const isExit = target.kind === "exit";
  const shortName = (name: KoText) => (isExit ? name.en : label(name));
  const first = target.follow[0];
  switch (verdict) {
    case "UNREADABLE":
      return {
        nextActionEn: `Retake the photo closer and steadier, look for a sign with ${shortName(first)}, or ask staff.`,
        needsStaff: true,
      };
    case "NO_TARGET":
      return {
        nextActionEn: isExit
          ? `This sign does not show ${first.en}. Look for a sign with ${label(first)}, or ask staff.`
          : `Look for a sign with ${label(first)}, or ask staff.`,
        needsStaff: true,
      };
    case "FOLLOW": {
      const arrow = followArrow(items);
      const name = shortName(foundFollowName(items, target, reader));
      if (!arrow) return { nextActionEn: `Follow this sign to ${name}.`, needsStaff: false };
      if (arrow === "left" || arrow === "right") return { nextActionEn: `Go ${arrow} for ${name}.`, needsStaff: false };
      return { nextActionEn: `Follow the ${arrow} arrow for ${name}.`, needsStaff: false };
    }
    case "NOT_THIS_WAY":
      return { nextActionEn: `Do not go this way. Look for a sign marked ${label(first)}.`, needsStaff: false };
    case "BOTH_LISTED": {
      const arrow = splitDirection(items);
      if (arrow) {
        return {
          nextActionEn: directionSentence(arrow, label(foundFollowName(items, target, reader, arrow))),
          needsStaff: false,
        };
      }
      return { nextActionEn: `Both are on this side. Look for the next sign marked ${label(first)}.`, needsStaff: true };
    }
  }
}

function busStopAction(verdict: SignVerdict, items: Classified[], target: SignCheckTarget): NextAction {
  const wanted = target.follow[0].ko;
  if (verdict === "FOLLOW") {
    const busKeys = keysOf(target.follow, BUS_KEYS);
    const busListed = items.some(
      (c) => c.readText.match === "follow" && busNumbers(c.readText.text).some((key) => busKeys.has(key)),
    );
    if (!busListed) {
      return {
        nextActionEn: `This is the ${label(target.atStation)} stop. Stops with the same name can be on both sides of the road. Check the direction on the map or ask the driver.`,
        needsStaff: false,
      };
    }
    const found = foundFollowName(items, target, BUS_KEYS).ko;
    return {
      nextActionEn: `Bus ${found} is listed on this stop sign. Stops with the same name can be on both sides of the road. Check the direction on the map or ask the driver.`,
      needsStaff: false,
    };
  }
  if (verdict === "UNREADABLE") {
    return {
      nextActionEn: `Retake the photo closer and steadier, look for a stop sign with ${wanted}, or ask staff.`,
      needsStaff: true,
    };
  }
  return {
    nextActionEn: `This sign does not list bus ${wanted}. Look for a stop sign with ${wanted}, or ask staff.`,
    needsStaff: true,
  };
}

function nextActionFor(verdict: SignVerdict, items: Classified[], target: SignCheckTarget, reader: KeyReader): NextAction {
  if (reader === DESTINATION_KEYS) return junctionAction(verdict, items, target);
  if (reader === BUS_KEYS) return busStopAction(verdict, items, target);
  return markerAction(verdict, items, target);
}

export function decideSign(reading: ModelSignReading, target: SignCheckTarget): SignCheckResult {
  const reader = keyReaderFor(target.kind);
  const followKeys = new Set([...keysOf(target.follow, reader), ...(reader === BUS_KEYS ? stopNameKeys(target) : [])]);
  const avoidKeys = keysOf(reader === EXIT_KEYS || reader === BUS_KEYS ? [] : target.avoid, reader);

  const items: Classified[] = reading.legible
    ? reading.texts.flatMap((t) => classify(t, followKeys, avoidKeys, reader))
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

  const { nextActionEn, needsStaff } = nextActionFor(verdict, items, target, reader);

  return {
    verdict,
    headlineEn: HEADLINES[verdict],
    readTexts,
    evidence: { fromPhotoEn: photoEvidence(reading.texts, reading.legible), fromRouteDataEn: target.evidenceEn },
    ignored,
    nextActionEn,
    ...(needsStaff && { staffPhrase: signCheckStaffPhrase(target) }),
  };
}
