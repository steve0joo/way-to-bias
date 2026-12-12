import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ChatComposer } from "./ChatComposer";

afterEach(cleanup);

describe("ChatComposer", () => {
  it("draws Send as an icon button that keeps its name for screen readers", () => {
    render(<ChatComposer onSend={vi.fn()} />);
    const send = screen.getByRole("button", { name: "Send" });
    expect(send.textContent).toBe("");
    expect(send.querySelector("svg[aria-hidden]")).toBeTruthy();
    expect(send.className).toContain("size-touch");
  });

  it("sends the typed text from the icon button and clears the box", () => {
    const onSend = vi.fn();
    render(<ChatComposer onSend={onSend} />);
    const box = screen.getByLabelText("Message") as HTMLInputElement;
    fireEvent.change(box, { target: { value: "  where is MD?  " } });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(onSend).toHaveBeenCalledExactlyOnceWith("where is MD?");
    expect(box.value).toBe("");
  });

  it("wraps a long question onto more lines instead of scrolling it sideways", () => {
    render(<ChatComposer onSend={vi.fn()} />);
    const box = screen.getByLabelText("Message") as HTMLTextAreaElement;
    expect(box.tagName).toBe("TEXTAREA");
    expect(box.getAttribute("rows")).toBe("1");
    Object.defineProperty(box, "scrollHeight", { configurable: true, value: 72 });
    fireEvent.change(box, { target: { value: "Where can I pick up my ticket for the second show tonight?" } });
    expect(box.style.height).toBe("72px");
    expect(box.className).toContain("resize-none");
  });

  it("sends with Enter and keeps Shift+Enter and typing in progress inside the box", () => {
    const onSend = vi.fn();
    render(<ChatComposer onSend={onSend} />);
    const box = screen.getByLabelText("Message");
    fireEvent.change(box, { target: { value: "hello" } });
    fireEvent.keyDown(box, { key: "Enter", shiftKey: true });
    fireEvent.keyDown(box, { key: "Enter", isComposing: true });
    expect(onSend).not.toHaveBeenCalled();
    fireEvent.keyDown(box, { key: "Enter" });
    expect(onSend).toHaveBeenCalledExactlyOnceWith("hello");
  });
});
