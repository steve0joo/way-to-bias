import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Tooltip, TooltipContent, TooltipTrigger } from "./Tooltip";

afterEach(cleanup);

function renderTip() {
  render(
    <div>
      <Tooltip>
        <TooltipTrigger>Alerts on</TooltipTrigger>
        <TooltipContent>Watching for new posts.</TooltipContent>
      </Tooltip>
      <p>outside</p>
    </div>,
  );
  return screen.getByRole("button", { name: "Alerts on" });
}

describe("Tooltip", () => {
  it("is closed at first but still describes its trigger", () => {
    const trigger = renderTip();
    expect(screen.queryByRole("tooltip")).toBeNull();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    const id = trigger.getAttribute("aria-describedby");
    expect(id && document.getElementById(id)?.textContent).toBe("Watching for new posts.");
  });

  it("opens on tap, since phones have no hover, and closes on a second tap", () => {
    const trigger = renderTip();
    fireEvent.click(trigger);
    expect(screen.getByRole("tooltip").textContent).toBe("Watching for new posts.");
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(trigger);
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("opens on mouse hover and keyboard focus", () => {
    const trigger = renderTip();
    fireEvent.pointerOver(trigger, { pointerType: "mouse" });
    expect(screen.getByRole("tooltip")).toBeTruthy();
    fireEvent.pointerOut(trigger, { pointerType: "mouse" });
    expect(screen.queryByRole("tooltip")).toBeNull();
    fireEvent.focus(trigger);
    expect(screen.getByRole("tooltip")).toBeTruthy();
  });

  it("closes on Escape and on a tap elsewhere", () => {
    const trigger = renderTip();
    fireEvent.click(trigger);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("tooltip")).toBeNull();
    fireEvent.click(trigger);
    fireEvent.pointerDown(screen.getByText("outside"));
    expect(screen.queryByRole("tooltip")).toBeNull();
  });
});
