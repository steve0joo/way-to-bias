import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { DemoSettings } from "@/lib/state/storage";
import { DemoMenu } from "./DemoMenu";

afterEach(cleanup);

const settings: DemoSettings = { simSegmentSec: 6, alertPollSec: 60 };

function renderMenu() {
  const onClose = vi.fn();
  const onChange = vi.fn();
  const onReset = vi.fn();
  const view = render(
    <DemoMenu open onClose={onClose} settings={settings} onChange={onChange} onReset={onReset} />,
  );
  return { ...view, onClose, onChange, onReset };
}

describe("DemoMenu", () => {
  it("is titled Presenter menu", () => {
    renderMenu();
    expect(screen.getByRole("dialog", { name: "Presenter menu" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Presenter menu" })).toBeTruthy();
  });

  it("renders nothing when closed", () => {
    render(<DemoMenu open={false} onClose={vi.fn()} settings={settings} onChange={vi.fn()} onReset={vi.fn()} />);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("Reset calls onReset", () => {
    const { onReset } = renderMenu();
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(onReset).toHaveBeenCalledTimes(1);
  });

  it("3 s calls onChange with a 3 second sim segment and keeps the alert polling", () => {
    const { onChange } = renderMenu();
    fireEvent.click(screen.getByRole("button", { name: "3 s" }));
    expect(onChange).toHaveBeenCalledWith({ simSegmentSec: 3, alertPollSec: 60 });
  });

  it("30 s calls onChange with 30 second alert polling", () => {
    const { onChange } = renderMenu();
    fireEvent.click(screen.getByRole("button", { name: "30 s" }));
    expect(onChange).toHaveBeenCalledWith({ simSegmentSec: 6, alertPollSec: 30 });
  });

  it("marks the chosen values with aria-pressed true and the rest false", () => {
    renderMenu();
    const pressed = (name: string) => screen.getByRole("button", { name }).getAttribute("aria-pressed");
    expect(pressed("6 s")).toBe("true");
    expect(pressed("60 s")).toBe("true");
    expect(pressed("3 s")).toBe("false");
    expect(pressed("12 s")).toBe("false");
    expect(pressed("30 s")).toBe("false");
  });

  it("Close calls onClose", () => {
    const { onClose } = renderMenu();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("has no mock text anywhere", () => {
    const { container } = renderMenu();
    expect(container.ownerDocument.body.textContent).not.toMatch(/mock/i);
    expect(container.ownerDocument.body.innerHTML).not.toMatch(/mock/i);
  });
});
