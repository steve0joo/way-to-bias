import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { DEVICE_FRAME_ID, DeviceFrame, scrollScreenToTop } from "./DeviceFrame";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("DeviceFrame", () => {
  it("자식을 화면 영역 안에 그린다", () => {
    render(<DeviceFrame><p>child</p></DeviceFrame>);
    const frame = document.getElementById(DEVICE_FRAME_ID);
    expect(frame).not.toBeNull();
    expect(frame?.contains(screen.getByText("child"))).toBe(true);
  });

  it("jumps the phone screen and the page back to the top without animating", () => {
    render(<DeviceFrame><p>child</p></DeviceFrame>);
    const phoneScreen = document.getElementById(DEVICE_FRAME_ID)!.firstElementChild as HTMLElement;
    phoneScreen.scrollTo = vi.fn();
    const pageScroll = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    scrollScreenToTop();
    expect(phoneScreen.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "instant" });
    expect(pageScroll).toHaveBeenCalledWith({ top: 0, behavior: "instant" });
  });

  it("still scrolls the page when there is no frame", () => {
    const pageScroll = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    scrollScreenToTop();
    expect(pageScroll).toHaveBeenCalledWith({ top: 0, behavior: "instant" });
  });
});
