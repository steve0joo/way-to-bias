import type { ReadText } from "@/types/contracts";
import { normalizeName, stripParens } from "./normalize";

const EXIT_TOKEN = /(\d+)\s*[~～∼]\s*(\d+)|\d+(?:-\d+)?/g;
const MAX_RANGE_LENGTH = 20;
const LINE_NUMBER = /(\d+)\s*호선|line\s*(\d+)/gi;
const LINE_MARK = /\d+\s*호선|line\s*\d+/i;
const PIECE_SEPARATORS = /[·ㆍ・•,/\n]/;
const BUS_SEPARATORS = /[\s·ㆍ・•,/]+/;

function unique(values: string[]): string[] {
  return [...new Set(values)];
}

function numberKey(digits: string): string {
  return String(Number(digits));
}

function rangeNumbers(from: number, to: number): string[] {
  if (to < from || to - from + 1 > MAX_RANGE_LENGTH) return [String(from), String(to)];
  return Array.from({ length: to - from + 1 }, (_, i) => String(from + i));
}

export function exitNumbers(text: string): string[] {
  return unique(
    [...text.matchAll(EXIT_TOKEN)].flatMap((m) =>
      m[1] !== undefined ? rangeNumbers(Number(m[1]), Number(m[2])) : [m[0]],
    ),
  );
}

export function hasLineMark(text: string): boolean {
  return LINE_MARK.test(text);
}

export function lineKeys(text: string, role: ReadText["role"]): string[] {
  const marked = hasLineMark(text);
  const keys = text
    .split(PIECE_SEPARATORS)
    .map((piece) => piece.trim())
    .filter((piece) => piece !== "")
    .flatMap((piece): string[] => {
      const numbers = [...piece.matchAll(LINE_NUMBER)].map((m) => numberKey(m[1] ?? m[2]));
      if (numbers.length > 0) return numbers;
      if (/^\d+$/.test(piece)) return role === "line" || marked ? [numberKey(piece)] : [];
      if (role !== "line" || /\d/.test(piece)) return [];
      const name = normalizeName(piece);
      return name === "" ? [] : [name];
    });
  return unique(keys);
}

export function busNumbers(text: string): string[] {
  return unique(
    text
      .split(BUS_SEPARATORS)
      .map((piece) => stripParens(piece).toLowerCase())
      .filter((piece) => piece !== ""),
  );
}
