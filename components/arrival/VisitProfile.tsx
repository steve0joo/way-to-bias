"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { cleanProfile } from "@/lib/agent/profile";
import type { FanProfile } from "@/types/contracts";
import { savedProfile, saveProfile } from "./fanProfile";

type Visit = { fan: FanProfile; updateFan(p: FanProfile): void };
const Context = createContext<Visit | null>(null);

function useStoredProfile(key: string, dates?: string[]): Visit {
  const [fan, setFan] = useState(() => cleanProfile(savedProfile(key), dates));
  function updateFan(p: FanProfile) {
    const next = cleanProfile(p, dates);
    if (JSON.stringify(next) === JSON.stringify(fan)) return;
    saveProfile(key, next);
    setFan(next);
  }
  return { fan, updateFan };
}

export function VisitProfile({ visitKey, dates, children }: { visitKey: string; dates?: string[]; children: ReactNode }) {
  const visit = useStoredProfile(visitKey, dates);
  return <Context.Provider value={visit}>{children}</Context.Provider>;
}

export function useVisit(key: string) {
  const shared = useContext(Context);
  const local = useStoredProfile(key);
  return shared ?? local;
}
