import { normalizeName } from "@/lib/sign/normalize";
import type { KoText } from "@/types/contracts";
import type { InoutTag } from "./client";

export type LoopSide = { follow: KoText; avoid: KoText };

const LOOP_LINE = "2호선";
const INNER: KoText = { ko: "내선순환", en: "Inner Circle Line" };
const OUTER: KoText = { ko: "외선순환", en: "Outer Circle Line" };
const BRANCH_STATIONS = new Set(["용답", "신답", "용두", "신설동", "도림천", "양천구청", "신정네거리", "까치산"]);

export function loopSide(lineName: string, from: string, to: string, tag: InoutTag): LoopSide | null {
  if (lineName.trim() !== LOOP_LINE) return null;
  if ([from, to].some((name) => BRANCH_STATIONS.has(normalizeName(name)))) return null;
  return tag === "1" ? { follow: INNER, avoid: OUTER } : { follow: OUTER, avoid: INNER };
}
