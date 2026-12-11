import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Drawer } from "./Drawer";

const originalSetPointerCapture = HTMLElement.prototype.setPointerCapture;
const setPointerCapture = vi.fn();

beforeEach(() => {
  setPointerCapture.mockClear();
  HTMLElement.prototype.setPointerCapture = setPointerCapture;
});

afterEach(() => {
  cleanup();
  HTMLElement.prototype.setPointerCapture = originalSetPointerCapture;
});

function renderDrawer(expanded: boolean, onExpandedChange = vi.fn()) {
  render(
    <Drawer
      label="Route"
      expanded={expanded}
      onExpandedChange={onExpandedChange}
      peek={<p>Peek text</p>}
      footer={<p>Footer text</p>}
    >
      <p>Body text</p>
    </Drawer>,
  );
  return { onExpandedChange, handle: screen.getByRole("button", { name: "Route" }) };
}

describe("Drawer", () => {
  it("is a section named by label with a handle that controls the body", () => {
    const { handle } = renderDrawer(false);
    expect(screen.getByRole("region", { name: "Route" })).toBeTruthy();
    expect(handle.getAttribute("aria-expanded")).toBe("false");
    const bodyId = handle.getAttribute("aria-controls");
    expect(bodyId).toBeTruthy();
    expect(document.getElementById(bodyId!)?.textContent).toContain("Body text");
  });

  it("reports aria-expanded true when expanded", () => {
    const { handle } = renderDrawer(true);
    expect(handle.getAttribute("aria-expanded")).toBe("true");
  });

  it("toggles through onExpandedChange when the handle is pressed", () => {
    const collapsed = renderDrawer(false);
    fireEvent.click(collapsed.handle);
    expect(collapsed.onExpandedChange).toHaveBeenLastCalledWith(true);
    cleanup();
    const open = renderDrawer(true);
    fireEvent.click(open.handle);
    expect(open.onExpandedChange).toHaveBeenLastCalledWith(false);
  });

  it("hides the body when collapsed but keeps it in the DOM, while peek and footer stay visible", () => {
    const { handle } = renderDrawer(false);
    const body = document.getElementById(handle.getAttribute("aria-controls")!)!;
    expect(body.hidden).toBe(true);
    expect(screen.getByText("Peek text")).toBeTruthy();
    expect(screen.getByText("Footer text")).toBeTruthy();
  });

  it("shows the body when expanded", () => {
    const { handle } = renderDrawer(true);
    const body = document.getElementById(handle.getAttribute("aria-controls")!)!;
    expect(body.hidden).toBe(false);
  });

  it("expands on an upward drag over 24px and ignores the click that follows", () => {
    const { handle, onExpandedChange } = renderDrawer(false);
    fireEvent.pointerDown(handle, { clientY: 300 });
    fireEvent.pointerUp(handle, { clientY: 270 });
    fireEvent.click(handle);
    expect(onExpandedChange).toHaveBeenCalledOnce();
    expect(onExpandedChange).toHaveBeenCalledWith(true);
  });

  it("collapses on a downward drag over 24px and ignores the click that follows", () => {
    const { handle, onExpandedChange } = renderDrawer(true);
    fireEvent.pointerDown(handle, { clientY: 100 });
    fireEvent.pointerUp(handle, { clientY: 130 });
    fireEvent.click(handle);
    expect(onExpandedChange).toHaveBeenCalledOnce();
    expect(onExpandedChange).toHaveBeenCalledWith(false);
  });

  it("treats a short drag as a plain press", () => {
    const { handle, onExpandedChange } = renderDrawer(false);
    fireEvent.pointerDown(handle, { clientY: 300 });
    fireEvent.pointerUp(handle, { clientY: 290 });
    fireEvent.click(handle);
    expect(onExpandedChange).toHaveBeenCalledOnce();
    expect(onExpandedChange).toHaveBeenCalledWith(true);
  });

  it("handles a click again after the ignored one", () => {
    const { handle, onExpandedChange } = renderDrawer(false);
    fireEvent.pointerDown(handle, { clientY: 300 });
    fireEvent.pointerUp(handle, { clientY: 200 });
    fireEvent.click(handle);
    fireEvent.click(handle);
    expect(onExpandedChange).toHaveBeenCalledTimes(2);
  });

  it("captures the pointer that pressed the handle", () => {
    const { handle } = renderDrawer(false);
    fireEvent.pointerDown(handle, { clientY: 300, pointerId: 7 });
    expect(setPointerCapture).toHaveBeenCalledWith(7);
  });

  it("does not ignore a later press when the drag was not followed by a click", () => {
    const { handle, onExpandedChange } = renderDrawer(false);
    fireEvent.pointerDown(handle, { clientY: 300 });
    fireEvent.pointerUp(handle, { clientY: 200 });
    fireEvent.pointerDown(handle, { clientY: 300 });
    fireEvent.click(handle);
    expect(onExpandedChange).toHaveBeenCalledTimes(2);
  });

  it("forgets the drag start when the pointer is cancelled", () => {
    const { handle, onExpandedChange } = renderDrawer(false);
    fireEvent.pointerDown(handle, { clientY: 300 });
    fireEvent.pointerCancel(handle);
    fireEvent.pointerUp(handle, { clientY: 200 });
    expect(onExpandedChange).not.toHaveBeenCalled();
  });

  it("collapses on Escape when expanded and moves focus to the handle", () => {
    const { handle, onExpandedChange } = renderDrawer(true);
    const inner = screen.getByText("Body text");
    fireEvent.keyDown(inner, { key: "Escape" });
    expect(onExpandedChange).toHaveBeenCalledWith(false);
    expect(document.activeElement).toBe(handle);
  });

  it("moves focus to the handle when a downward drag or a tap collapses it", () => {
    const dragged = renderDrawer(true);
    fireEvent.pointerDown(dragged.handle, { clientY: 200 });
    fireEvent.pointerUp(dragged.handle, { clientY: 260 });
    expect(document.activeElement).toBe(dragged.handle);
    cleanup();
    const tapped = renderDrawer(true);
    fireEvent.click(tapped.handle);
    expect(document.activeElement).toBe(tapped.handle);
  });

  it("ignores Escape when collapsed", () => {
    const { onExpandedChange } = renderDrawer(false);
    fireEvent.keyDown(screen.getByText("Peek text"), { key: "Escape" });
    expect(onExpandedChange).not.toHaveBeenCalled();
  });
});
