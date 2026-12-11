import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { headingFromEvent, useHeading } from "./heading";

function orientationEvent(type: string, fields: { alpha: number | null; absolute: boolean; webkitCompassHeading?: number }) {
  return Object.assign(new Event(type), fields);
}

afterEach(() => {
  Reflect.deleteProperty(window, "ondeviceorientationabsolute");
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("headingFromEvent", () => {
  it("uses webkitCompassHeading first", () => {
    expect(headingFromEvent({ webkitCompassHeading: 45, alpha: 10, absolute: false })).toBe(45);
  });

  it("turns absolute alpha into a clockwise heading", () => {
    expect(headingFromEvent({ alpha: 90, absolute: true })).toBe(270);
    expect(headingFromEvent({ alpha: 0, absolute: true })).toBe(0);
  });

  it("is null when the event is not absolute and has no webkit value", () => {
    expect(headingFromEvent({ alpha: 90, absolute: false })).toBeNull();
    expect(headingFromEvent({ webkitCompassHeading: null, alpha: 90, absolute: false })).toBeNull();
  });

  it("is null when alpha is null", () => {
    expect(headingFromEvent({ alpha: null, absolute: true })).toBeNull();
  });

  it("keeps the value in [0, 360)", () => {
    expect(headingFromEvent({ webkitCompassHeading: 360, alpha: null, absolute: false })).toBe(0);
    expect(headingFromEvent({ alpha: 360, absolute: true })).toBe(0);
  });
});

describe("useHeading", () => {
  it("needs permission and adds no listener before permission when requestPermission is a function", () => {
    vi.stubGlobal("DeviceOrientationEvent", { requestPermission: vi.fn().mockResolvedValue("granted") });
    const add = vi.spyOn(window, "addEventListener");
    const { result } = renderHook(() => useHeading());
    expect(result.current.needsPermission).toBe(true);
    expect(add.mock.calls.some(([type]) => String(type).startsWith("deviceorientation"))).toBe(false);
  });

  it("adds the listener after permission is granted", async () => {
    vi.stubGlobal("DeviceOrientationEvent", { requestPermission: vi.fn().mockResolvedValue("granted") });
    const { result } = renderHook(() => useHeading());
    await act(() => result.current.requestPermission());
    expect(result.current.needsPermission).toBe(false);
    act(() => {
      window.dispatchEvent(orientationEvent("deviceorientation", { webkitCompassHeading: 45, alpha: 0, absolute: false }));
    });
    expect(result.current.headingDeg).toBe(45);
  });

  it("keeps headingDeg null when permission is denied", async () => {
    vi.stubGlobal("DeviceOrientationEvent", { requestPermission: vi.fn().mockResolvedValue("denied") });
    const { result } = renderHook(() => useHeading());
    await act(() => result.current.requestPermission());
    act(() => {
      window.dispatchEvent(orientationEvent("deviceorientation", { webkitCompassHeading: 45, alpha: 0, absolute: false }));
    });
    expect(result.current.headingDeg).toBeNull();
  });

  it("keeps headingDeg null when requestPermission throws", async () => {
    vi.stubGlobal("DeviceOrientationEvent", { requestPermission: vi.fn().mockRejectedValue(new Error("gesture")) });
    const { result } = renderHook(() => useHeading());
    await act(() => result.current.requestPermission());
    act(() => {
      window.dispatchEvent(orientationEvent("deviceorientation", { webkitCompassHeading: 45, alpha: 0, absolute: false }));
    });
    expect(result.current.headingDeg).toBeNull();
  });

  it("listens without permission when requestPermission is not a function", () => {
    vi.stubGlobal("DeviceOrientationEvent", {});
    const { result } = renderHook(() => useHeading());
    expect(result.current.needsPermission).toBe(false);
    act(() => {
      window.dispatchEvent(orientationEvent("deviceorientation", { alpha: 90, absolute: true }));
    });
    expect(result.current.headingDeg).toBe(270);
  });

  it("uses deviceorientationabsolute when ondeviceorientationabsolute exists", () => {
    vi.stubGlobal("DeviceOrientationEvent", {});
    Object.defineProperty(window, "ondeviceorientationabsolute", { value: null, configurable: true, writable: true });
    const add = vi.spyOn(window, "addEventListener");
    const { result } = renderHook(() => useHeading());
    expect(add.mock.calls.map(([type]) => type)).toContain("deviceorientationabsolute");
    act(() => {
      window.dispatchEvent(orientationEvent("deviceorientationabsolute", { alpha: 90, absolute: true }));
    });
    expect(result.current.headingDeg).toBe(270);
  });

  it("removes the listener on unmount", () => {
    vi.stubGlobal("DeviceOrientationEvent", {});
    const remove = vi.spyOn(window, "removeEventListener");
    const { unmount } = renderHook(() => useHeading());
    unmount();
    expect(remove.mock.calls.map(([type]) => type)).toContain("deviceorientation");
  });
});
