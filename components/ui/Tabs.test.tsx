import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Tabs } from "./Tabs";

afterEach(cleanup);

const items = [
  { id: "a", label: "Photo" },
  { id: "b", label: "URL" },
];

describe("Tabs", () => {
  it("tablist와 tab 역할을 둔다", () => {
    render(<Tabs items={items} value="a" onChange={() => {}} />);
    expect(screen.getByRole("tablist")).toBeTruthy();
    expect(screen.getAllByRole("tab")).toHaveLength(2);
  });

  it("선택된 탭만 data-state=active이다", () => {
    render(<Tabs items={items} value="b" onChange={() => {}} />);
    expect(screen.getByRole("tab", { name: "URL" }).getAttribute("data-state")).toBe("active");
    expect(screen.getByRole("tab", { name: "Photo" }).getAttribute("data-state")).toBe("inactive");
  });

  it("다른 탭을 누르면 onChange(id)를 부른다", () => {
    const onChange = vi.fn();
    render(<Tabs items={items} value="a" onChange={onChange} />);
    fireEvent.mouseDown(screen.getByRole("tab", { name: "URL" }), { button: 0, ctrlKey: false });
    expect(onChange).toHaveBeenCalledWith("b");
  });

  it("ArrowRight로 다음 탭에 포커스가 가고 onChange가 불린다", async () => {
    const onChange = vi.fn();
    render(<Tabs items={items} value="a" onChange={onChange} />);
    const first = screen.getByRole("tab", { name: "Photo" });
    first.focus();
    fireEvent.keyDown(first, { key: "ArrowRight" });
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("tab", { name: "URL" })));
    expect(onChange).toHaveBeenCalledWith("b");
  });

  it("포커스한 탭만 tabindex 0이고 나머지는 -1이다", async () => {
    render(<Tabs items={items} value="a" onChange={() => {}} />);
    const first = screen.getByRole("tab", { name: "Photo" });
    first.focus();
    await waitFor(() => expect(first.getAttribute("tabindex")).toBe("0"));
    expect(screen.getByRole("tab", { name: "URL" }).getAttribute("tabindex")).toBe("-1");
  });
});
