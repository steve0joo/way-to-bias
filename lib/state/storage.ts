import type { AppPhase, AppState } from "@/types/contracts";
import { initialState } from "./reducer";

export const STATE_KEY = "choiae.state.v1";
export const DEMO_KEY = "choiae.demo.v1";
export const TAB_KEY = "choiae.tab.v1";

export type DemoSettings = { simSegmentSec: 3 | 6 | 12; alertPollSec: 30 | 60 };

export const defaultDemoSettings: DemoSettings = { simSegmentSec: 6, alertPollSec: 60 };

const PHASES: readonly AppPhase[] = ["poster", "account", "origin", "navigate", "arrived", "route_complete"];
const SIM_SEGMENT_SECS: readonly DemoSettings["simSegmentSec"][] = [3, 6, 12];
const ALERT_POLL_SECS: readonly DemoSettings["alertPollSec"][] = [30, 60];

function readJson(storage: Storage, key: string): unknown {
  try {
    const raw = storage.getItem(key);
    return raw === null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
}

function writeJson(storage: Storage, key: string, value: unknown): void {
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {}
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function loadState(storage: Storage): AppState {
  const saved = readJson(storage, STATE_KEY);
  if (!isRecord(saved) || !PHASES.includes(saved.phase as AppPhase)) return initialState;
  const state: AppState = {
    ...(saved as Partial<AppState>),
    phase: saved.phase as AppPhase,
    stepIndex: typeof saved.stepIndex === "number" && saved.stepIndex >= 0 ? saved.stepIndex : 0,
    mode: saved.mode === "sim" ? "sim" : "gps",
  };
  if (state.phase === "navigate" && !state.route) {
    if (!state.venueId) return initialState;
    return { ...state, phase: "origin", origin: undefined, route: undefined, stepIndex: 0 };
  }
  if (state.phase === "route_complete" && !state.route?.destination) return initialState;
  return state;
}

export function saveState(storage: Storage, state: AppState): void {
  writeJson(storage, STATE_KEY, state);
}

export function loadDemoSettings(storage: Storage): DemoSettings {
  const saved = readJson(storage, DEMO_KEY);
  if (!isRecord(saved)) return defaultDemoSettings;
  const simSegmentSec = SIM_SEGMENT_SECS.find((value) => value === saved.simSegmentSec);
  const alertPollSec = ALERT_POLL_SECS.find((value) => value === saved.alertPollSec);
  return {
    simSegmentSec: simSegmentSec ?? defaultDemoSettings.simSegmentSec,
    alertPollSec: alertPollSec ?? defaultDemoSettings.alertPollSec,
  };
}

export function saveDemoSettings(storage: Storage, s: DemoSettings): void {
  writeJson(storage, DEMO_KEY, s);
}

export function clearAppStorage(storage: Storage): void {
  const keys = Array.from({ length: storage.length }, (_, index) => storage.key(index)).filter(
    (key): key is string => key !== null && key !== DEMO_KEY,
  );
  for (const key of keys) storage.removeItem(key);
}

export function clearAppStorageOnNewTab(session: Storage, local: Storage): void {
  if (readJson(session, TAB_KEY) === true) return;
  clearAppStorage(local);
  writeJson(session, TAB_KEY, true);
}
