import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { getPayGuide } from "@/lib/fares/payGuide";
import { PayGuideSheet, sourceLine } from "./PayGuideSheet";

const guide = getPayGuide();
const section = (topic: string) => guide.sections.find((s) => s.topic === topic)!;

afterEach(cleanup);

function renderSheet(topic: "which" | "bus" = "which", fareWon?: { min: number; max: number }) {
  const onClose = vi.fn();
  render(<PayGuideSheet open initialTopic={topic} fareWon={fareWon} onClose={onClose} />);
  return onClose;
}

describe("sourceLine", () => {
  it("names each source once and the day it was checked", () => {
    expect(
      sourceLine([
        { label: "Visit Seoul", url: "https://a.example", checkedAt: "2026-12-12" },
        { label: "Visit Seoul", url: "https://b.example", checkedAt: "2026-12-12" },
        { label: "Seoul Metro", url: "https://c.example", checkedAt: "2026-12-12" },
      ]),
    ).toBe("Source: Visit Seoul, Seoul Metro. Checked Dec 12, 2026.");
  });
});

describe("PayGuideSheet", () => {
  it("renders nothing while closed", () => {
    render(<PayGuideSheet open={false} initialTopic="which" onClose={() => {}} />);
    expect(screen.queryByRole("dialog")).toBeNull();
  });
  it("opens on the given topic with one tab per section", () => {
    renderSheet("bus");
    const tabs = within(screen.getByRole("tablist")).getAllByRole("tab");
    expect(tabs.map((tab) => tab.textContent)).toEqual(guide.sections.map((s) => s.tabEn));
    expect(screen.getByRole("tab", { name: "Bus" }).getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("heading", { name: section("bus").titleEn })).toBeTruthy();
  });
  it("shows every sentence of the section exactly as the data has it", () => {
    renderSheet("bus");
    const panel = within(screen.getByRole("tabpanel"));
    for (const fact of section("bus").facts) expect(panel.getByText(fact.textEn)).toBeTruthy();
  });
  it("numbers the steps in order", () => {
    renderSheet("bus");
    const steps = screen.getAllByTestId("fact-step").map((mark) => mark.textContent);
    expect(steps).toEqual(section("bus").facts.filter((f) => f.mark === "step").map((_, i) => String(i + 1)));
  });
  it("compares the two ways to pay on the Which tab", () => {
    renderSheet("which");
    for (const option of section("which").options ?? []) {
      const card = within(screen.getByTestId(`option-${option.id}`));
      expect(card.getByText(option.nameEn)).toBeTruthy();
      for (const fact of option.facts) expect(card.getByText(fact.textEn)).toBeTruthy();
    }
  });
  it("spaces the sentences on each way to pay so they are easy to read", () => {
    renderSheet("which");
    const [option] = section("which").options ?? [];
    const list = within(screen.getByTestId(`option-${option.id}`)).getByText(option.facts[0].textEn).closest("ul")!;
    expect(list.className).toContain("gap-gutter-md");
    expect(list.className).toContain("leading-relaxed");
  });

  it("shows the route fare by card only when the route has one", () => {
    renderSheet("which", { min: 1750, max: 1750 });
    expect(screen.getByText("₩1,750")).toBeTruthy();
    cleanup();
    renderSheet("which");
    expect(screen.queryByText(/₩/)).toBeNull();
  });
  it("shows the Korean words to look for under the English on a machine tab", () => {
    renderSheet("which");
    fireEvent.click(screen.getByRole("tab", { name: "Top up" }));
    const sign = section("top_up").sign!;
    expect(screen.getByText(sign.en)).toBeTruthy();
    expect(screen.getByText(sign.ko).getAttribute("lang")).toBe("ko");
  });
  it("names the sources and the check date under every tab", () => {
    renderSheet("which");
    expect(screen.getByText(sourceLine(guide.sources))).toBeTruthy();
  });
  it("closes with Close", () => {
    const onClose = renderSheet();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
