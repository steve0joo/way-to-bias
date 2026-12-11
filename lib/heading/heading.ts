import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

type OrientationReading = { webkitCompassHeading?: number | null; alpha: number | null; absolute: boolean };

type PermissionAnswer = "unasked" | "granted" | "denied";

type OrientationPermissionApi = { requestPermission?: () => Promise<"granted" | "denied"> };

function normalize(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

export function headingFromEvent(e: OrientationReading): number | null {
  if (typeof e.webkitCompassHeading === "number") return normalize(e.webkitCompassHeading);
  if (!e.absolute || e.alpha === null) return null;
  return normalize(360 - e.alpha);
}

function permissionApi(): OrientationPermissionApi | null {
  if (typeof DeviceOrientationEvent === "undefined") return null;
  const api = DeviceOrientationEvent as unknown as OrientationPermissionApi;
  return typeof api.requestPermission === "function" ? api : null;
}

function subscribeNothing(): () => void {
  return () => {};
}

export function useHeading(): { headingDeg: number | null; needsPermission: boolean; requestPermission(): Promise<void> } {
  const requiresPermission = useSyncExternalStore(
    subscribeNothing,
    () => permissionApi() !== null,
    () => false,
  );
  const [answer, setAnswer] = useState<PermissionAnswer>("unasked");
  const [headingDeg, setHeadingDeg] = useState<number | null>(null);
  const listening = !requiresPermission || answer === "granted";

  useEffect(() => {
    if (!listening) return;
    const type = "ondeviceorientationabsolute" in window ? "deviceorientationabsolute" : "deviceorientation";
    const onOrientation = (e: Event) => {
      const next = headingFromEvent(e as unknown as OrientationReading);
      if (next !== null) setHeadingDeg(next);
    };
    window.addEventListener(type, onOrientation);
    return () => window.removeEventListener(type, onOrientation);
  }, [listening]);

  const requestPermission = useCallback(async () => {
    const api = permissionApi();
    if (!api?.requestPermission) return;
    try {
      setAnswer((await api.requestPermission()) === "granted" ? "granted" : "denied");
    } catch {
      setAnswer("denied");
    }
  }, []);

  return {
    headingDeg: listening ? headingDeg : null,
    needsPermission: requiresPermission && answer === "unasked",
    requestPermission,
  };
}
