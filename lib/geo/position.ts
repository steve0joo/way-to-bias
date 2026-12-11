import { useEffect, useState, useSyncExternalStore } from "react";
import type { LatLng } from "@/types/contracts";

export type Fix = { position: LatLng; accuracyM: number };

type GeoError = "denied" | "unavailable";

const POSITION_OPTIONS: PositionOptions = { enableHighAccuracy: true, maximumAge: 2000, timeout: 15000 };

function availableGeolocation(): Geolocation | null {
  if (typeof navigator === "undefined" || !navigator.geolocation) return null;
  if (globalThis.isSecureContext === false) return null;
  return navigator.geolocation;
}

function toFix(p: GeolocationPosition): Fix {
  return { position: { lat: p.coords.latitude, lng: p.coords.longitude }, accuracyM: p.coords.accuracy };
}

function toGeoError(e: GeolocationPositionError): GeoError {
  return e.code === e.PERMISSION_DENIED ? "denied" : "unavailable";
}

function subscribeNothing(): () => void {
  return () => {};
}

export function useGeolocation(enabled: boolean): { fix: Fix | null; error: "denied" | "unavailable" | null } {
  const supported = useSyncExternalStore(
    subscribeNothing,
    () => availableGeolocation() !== null,
    () => true,
  );
  const [state, setState] = useState<{ fix: Fix | null; error: GeoError | null }>({ fix: null, error: null });

  useEffect(() => {
    const geolocation = availableGeolocation();
    if (!enabled || !geolocation) return;
    const id = geolocation.watchPosition(
      (p) => setState({ fix: toFix(p), error: null }),
      (e) => setState((prev) => ({ fix: prev.fix, error: toGeoError(e) })),
      POSITION_OPTIONS,
    );
    return () => geolocation.clearWatch(id);
  }, [enabled]);

  if (!enabled) return { fix: null, error: null };
  if (!supported) return { fix: null, error: "unavailable" };
  return state;
}

export function getCurrentFix(): Promise<Fix> {
  const geolocation = availableGeolocation();
  if (!geolocation) return Promise.reject(new Error("unavailable"));
  return new Promise((resolve, reject) => {
    geolocation.getCurrentPosition(
      (p) => resolve(toFix(p)),
      (e) => reject(new Error(toGeoError(e))),
      POSITION_OPTIONS,
    );
  });
}
