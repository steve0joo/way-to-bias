import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getCurrentFix, useGeolocation } from "./position";

type Success = (p: GeolocationPosition) => void;
type Failure = (e: GeolocationPositionError) => void;

function positionOf(lat: number, lng: number, accuracy: number): GeolocationPosition {
  return { coords: { latitude: lat, longitude: lng, accuracy }, timestamp: 0 } as unknown as GeolocationPosition;
}

function errorOf(code: number): GeolocationPositionError {
  return { code, message: "", PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 } as GeolocationPositionError;
}

function fakeGeolocation() {
  const calls: { success: Success; failure: Failure }[] = [];
  const geolocation = {
    watchPosition: vi.fn((success: Success, failure: Failure) => {
      calls.push({ success, failure });
      return 7;
    }),
    clearWatch: vi.fn(),
    getCurrentPosition: vi.fn((success: Success, failure: Failure) => {
      calls.push({ success, failure });
    }),
  };
  return { geolocation, calls };
}

function installGeolocation(value: unknown) {
  Object.defineProperty(navigator, "geolocation", { value, configurable: true });
}

beforeEach(() => {
  vi.stubGlobal("isSecureContext", true);
});

afterEach(() => {
  Reflect.deleteProperty(navigator, "geolocation");
  vi.unstubAllGlobals();
});

describe("useGeolocation", () => {
  it("reports unavailable when navigator.geolocation is missing", () => {
    installGeolocation(undefined);
    const { result } = renderHook(() => useGeolocation(true));
    expect(result.current).toEqual({ fix: null, error: "unavailable" });
  });

  it("reports unavailable when the page is not a secure context", () => {
    const { geolocation } = fakeGeolocation();
    installGeolocation(geolocation);
    vi.stubGlobal("isSecureContext", false);
    const { result } = renderHook(() => useGeolocation(true));
    expect(result.current.error).toBe("unavailable");
    expect(geolocation.watchPosition).not.toHaveBeenCalled();
  });

  it("reports denied on PERMISSION_DENIED", () => {
    const { geolocation, calls } = fakeGeolocation();
    installGeolocation(geolocation);
    const { result } = renderHook(() => useGeolocation(true));
    act(() => calls[0].failure(errorOf(1)));
    expect(result.current).toEqual({ fix: null, error: "denied" });
  });

  it("reports unavailable on POSITION_UNAVAILABLE", () => {
    const { geolocation, calls } = fakeGeolocation();
    installGeolocation(geolocation);
    const { result } = renderHook(() => useGeolocation(true));
    act(() => calls[0].failure(errorOf(2)));
    expect(result.current.error).toBe("unavailable");
  });

  it("puts coords and accuracy into fix on success", () => {
    const { geolocation, calls } = fakeGeolocation();
    installGeolocation(geolocation);
    const { result } = renderHook(() => useGeolocation(true));
    act(() => calls[0].success(positionOf(37.5, 127.1, 12)));
    expect(result.current).toEqual({ fix: { position: { lat: 37.5, lng: 127.1 }, accuracyM: 12 }, error: null });
    expect(geolocation.watchPosition).toHaveBeenCalledWith(expect.any(Function), expect.any(Function), {
      enableHighAccuracy: true,
      maximumAge: 2000,
      timeout: 15000,
    });
  });

  it("does not call watchPosition when disabled", () => {
    const { geolocation } = fakeGeolocation();
    installGeolocation(geolocation);
    const { result } = renderHook(() => useGeolocation(false));
    expect(geolocation.watchPosition).not.toHaveBeenCalled();
    expect(result.current).toEqual({ fix: null, error: null });
  });

  it("calls clearWatch on unmount", () => {
    const { geolocation } = fakeGeolocation();
    installGeolocation(geolocation);
    const { unmount } = renderHook(() => useGeolocation(true));
    unmount();
    expect(geolocation.clearWatch).toHaveBeenCalledWith(7);
  });
});

describe("getCurrentFix", () => {
  it("resolves with the fix", async () => {
    const { geolocation, calls } = fakeGeolocation();
    installGeolocation(geolocation);
    const pending = getCurrentFix();
    calls[0].success(positionOf(37.5, 127.1, 30));
    await expect(pending).resolves.toEqual({ position: { lat: 37.5, lng: 127.1 }, accuracyM: 30 });
  });

  it("rejects with denied on PERMISSION_DENIED", async () => {
    const { geolocation, calls } = fakeGeolocation();
    installGeolocation(geolocation);
    const pending = getCurrentFix();
    calls[0].failure(errorOf(1));
    await expect(pending).rejects.toThrow("denied");
  });

  it("rejects with unavailable when navigator.geolocation is missing", async () => {
    installGeolocation(undefined);
    await expect(getCurrentFix()).rejects.toThrow("unavailable");
  });

  it("rejects with unavailable when the page is not a secure context", async () => {
    installGeolocation(fakeGeolocation().geolocation);
    vi.stubGlobal("isSecureContext", false);
    await expect(getCurrentFix()).rejects.toThrow("unavailable");
  });
});
