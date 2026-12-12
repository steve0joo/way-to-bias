import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { BottomSheet } from "./BottomSheet";
import { DEVICE_FRAME_ID, DeviceFrame } from "./DeviceFrame";

afterEach(cleanup);

describe("BottomSheet", () => {
  it("열리면 title을 이름으로 가진 dialog를 보인다", () => {
    render(<BottomSheet open onClose={() => {}} title="Check a sign">content</BottomSheet>);
    expect(screen.getByRole("dialog", { name: "Check a sign" })).toBeTruthy();
    expect(screen.getByText("content")).toBeTruthy();
  });

  it("Esc를 누르면 onClose를 부른다", () => {
    const onClose = vi.fn();
    render(<BottomSheet open onClose={onClose} title="Check a sign">content</BottomSheet>);
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("Close 버튼을 누르면 onClose를 부른다", () => {
    const onClose = vi.fn();
    render(<BottomSheet open onClose={onClose} title="Check a sign">content</BottomSheet>);
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("open이 false면 dialog가 없다", () => {
    render(<BottomSheet open={false} onClose={() => {}} title="Check a sign">content</BottomSheet>);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("열린 상태에서 data-state가 open이다", () => {
    render(<BottomSheet open onClose={() => {}} title="Check a sign">content</BottomSheet>);
    expect(screen.getByRole("dialog").getAttribute("data-state")).toBe("open");
  });

  it("아래쪽 여백에 안전 영역을 더한다", () => {
    render(<BottomSheet open onClose={() => {}} title="Check a sign">content</BottomSheet>);
    expect(screen.getByRole("dialog").classList.contains("pb-sheet-bottom")).toBe(true);
  });

  it("기기 프레임 안에서 열리면 시트도 프레임 안에 그린다", () => {
    render(
      <DeviceFrame>
        <BottomSheet open onClose={() => {}} title="Check a sign">content</BottomSheet>
      </DeviceFrame>,
    );
    expect(document.getElementById(DEVICE_FRAME_ID)?.contains(screen.getByRole("dialog"))).toBe(true);
  });
});
