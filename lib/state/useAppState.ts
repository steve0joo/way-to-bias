"use client";

import { useCallback, useEffect, useReducer } from "react";
import type { AppState } from "@/types/contracts";
import { appReducer, type AppAction } from "./reducer";
import {
  clearAppStorage,
  clearAppStorageOnNewTab,
  defaultDemoSettings,
  loadDemoSettings,
  loadState,
  saveDemoSettings,
  saveState,
  type DemoSettings,
} from "./storage";

type HookState = { app: AppState | null; demo: DemoSettings };

type HookAction =
  | { type: "hydrated"; app: AppState; demo: DemoSettings }
  | { type: "demoChanged"; demo: DemoSettings }
  | { type: "app"; action: AppAction };

function hookReducer(state: HookState, action: HookAction): HookState {
  switch (action.type) {
    case "hydrated":
      return { app: action.app, demo: action.demo };
    case "demoChanged":
      return { ...state, demo: action.demo };
    case "app":
      return state.app === null ? state : { ...state, app: appReducer(state.app, action.action) };
  }
}

export function useAppState(): {
  state: AppState | null;
  dispatch(a: AppAction): void;
  demo: DemoSettings;
  setDemo(s: DemoSettings): void;
  reset(): void;
} {
  const [{ app, demo }, send] = useReducer(hookReducer, { app: null, demo: defaultDemoSettings });

  useEffect(() => {
    clearAppStorageOnNewTab(sessionStorage, localStorage);
    send({ type: "hydrated", app: loadState(localStorage), demo: loadDemoSettings(localStorage) });
  }, []);

  useEffect(() => {
    if (app !== null) saveState(localStorage, app);
  }, [app]);

  const dispatch = useCallback((action: AppAction) => send({ type: "app", action }), []);

  const setDemo = useCallback((s: DemoSettings) => {
    saveDemoSettings(localStorage, s);
    send({ type: "demoChanged", demo: s });
  }, []);

  const reset = useCallback(() => {
    clearAppStorage(localStorage);
    send({ type: "app", action: { type: "reset" } });
  }, []);

  return { state: app, dispatch, demo, setDemo, reset };
}
