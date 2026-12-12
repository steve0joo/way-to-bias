import { normalizeName, stripParens } from "@/lib/sign/normalize";

export type EnNames = {
  stations: Record<string, string>;
  lines: Record<string, string>;
};

type Obj = Record<string, unknown>;
type StepPair = { ko: Obj; en: Obj };

function isObj(v: unknown): v is Obj {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function list(v: unknown): unknown[] | null {
  return Array.isArray(v) ? v : null;
}

function props(step: unknown): Obj | null {
  return isObj(step) && isObj(step.properties) ? step.properties : null;
}

function sameLength(a: unknown, b: unknown): boolean {
  if (a === undefined && b === undefined) return true;
  const la = list(a);
  const lb = list(b);
  return la !== null && lb !== null && la.length === lb.length;
}

function alignedSteps(rawKo: unknown, rawEn: unknown): StepPair[] | null {
  if (!isObj(rawKo) || !isObj(rawEn) || rawKo.status !== "OK" || rawEn.status !== "OK") return null;
  const routesKo = list(rawKo.routes);
  const routesEn = list(rawEn.routes);
  if (!routesKo || !routesEn || routesKo.length !== routesEn.length) return null;

  const pairs: StepPair[] = [];
  for (let i = 0; i < routesKo.length; i++) {
    const rKo = routesKo[i];
    const rEn = routesEn[i];
    const stepsKo = isObj(rKo) ? list(rKo.steps) : null;
    const stepsEn = isObj(rEn) ? list(rEn.steps) : null;
    if (!stepsKo || !stepsEn || stepsKo.length !== stepsEn.length) return null;
    for (let j = 0; j < stepsKo.length; j++) {
      const ko = props(stepsKo[j]);
      const en = props(stepsEn[j]);
      if (!ko || !en || ko.type !== en.type) return null;
      if (!sameLength(ko.stops, en.stops) || !sameLength(ko.vehicles, en.vehicles)) return null;
      pairs.push({ ko, en });
    }
  }
  return pairs;
}

function names(v: unknown): (string | null)[] {
  return (list(v) ?? []).map((item) => (isObj(item) && typeof item.name === "string" ? item.name : null));
}

function addFirst(table: Record<string, string>, key: string, ko: string, en: string) {
  if (key === "" || en === "" || en === ko || Object.hasOwn(table, key)) return;
  table[key] = en;
}

export function pairTransitNames(rawKo: unknown, rawEn: unknown): EnNames | null {
  const pairs = alignedSteps(rawKo, rawEn);
  if (!pairs) return null;

  const result: EnNames = { stations: {}, lines: {} };
  for (const { ko, en } of pairs) {
    const stopsEn = names(en.stops);
    names(ko.stops).forEach((nameKo, k) => {
      const nameEn = stopsEn[k];
      if (nameKo === null || nameEn === null) return;
      const stationKo = stripParens(nameKo);
      addFirst(result.stations, normalizeName(stationKo), stationKo, stripParens(nameEn).replace(/\s*\|\s*/g, " · "));
    });
    const vehiclesEn = names(en.vehicles);
    names(ko.vehicles).forEach((nameKo, k) => {
      const nameEn = vehiclesEn[k];
      if (nameKo === null || nameEn === null) return;
      addFirst(result.lines, nameKo, nameKo, nameEn.trim());
    });
  }
  return result;
}
