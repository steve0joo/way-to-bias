import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { DEVICE_FRAME_ID, DeviceFrame } from "./DeviceFrame";

afterEach(cleanup);

describe("DeviceFrame", () => {
  it("자식을 화면 영역 안에 그린다", () => {
    render(<DeviceFrame><p>child</p></DeviceFrame>);
    const frame = document.getElementById(DEVICE_FRAME_ID);
    expect(frame).not.toBeNull();
    expect(frame?.contains(screen.getByText("child"))).toBe(true);
  });
});
