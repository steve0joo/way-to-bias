import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { POSTER_SCAN_ANNOUNCE_MS, POSTER_SCAN_HOLD_MS, POSTER_SCAN_STEP_MS, PosterScan, type PosterScanFields } from "./PosterScan";

const read: PosterScanFields = {
  artist: "NOVA9",
  eventTitle: "NOVA9 WORLD TOUR [ORBIT] IN SEOUL",
  dates: ["2026-12-12", "2026-12-13"],
  venueText: "KSPO DOME",
};

function value(label: string) {
  return screen.getByTestId(`poster-scan-${label}`);
}

function card() {
  return screen.getByRole("region", { name: /^Reading/ }).querySelector("[aria-busy]")!;
}

function step(ms = POSTER_SCAN_STEP_MS) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("PosterScan", () => {
  it("shows four empty fields and stays busy while the poster is being read", () => {
    render(<PosterScan source="photo" extracted={null} />);
    expect(within(screen.getByRole("region", { name: "Reading your poster" })).getByRole("heading", { name: "Reading your poster" })).toBeTruthy();
    expect(card().getAttribute("aria-busy")).toBe("true");
    for (const label of ["artist", "show", "dates", "venue"]) expect(value(label).textContent).toBe("");
    step(POSTER_SCAN_STEP_MS * 10);
    expect(value("artist").textContent).toBe("");
  });

  it("names the ticket page when started from a link", () => {
    render(<PosterScan source="link" extracted={null} />);
    expect(screen.getByRole("heading", { name: "Reading the ticket page" })).toBeTruthy();
  });

  it("fills artist, show, dates and venue one at a time once the result arrives", () => {
    const { rerender } = render(<PosterScan source="photo" extracted={null} />);
    rerender(<PosterScan source="photo" extracted={read} />);
    expect(value("artist").textContent).toBe("");
    step();
    expect(value("artist").textContent).toBe("NOVA9");
    expect(value("show").textContent).toBe("");
    step();
    expect(value("show").textContent).toBe("NOVA9 WORLD TOUR [ORBIT] IN SEOUL");
    step();
    expect(value("dates").textContent).toBe("2026-12-12, 2026-12-13");
    expect(value("venue").textContent).toBe("");
    step();
    expect(value("venue").textContent).toBe("KSPO DOME");
    expect(card().getAttribute("aria-busy")).toBe("false");
  });

  it("says a field was not printed instead of inventing it", () => {
    render(<PosterScan source="photo" extracted={{ artist: null, eventTitle: null, dates: [], venueText: "KSPO DOME" }} />);
    for (let i = 0; i < 4; i++) step();
    expect(value("artist").textContent).toBe("Not on the poster");
    expect(value("dates").textContent).toBe("Not on the poster");
    expect(value("venue").textContent).toBe("KSPO DOME");
  });

  it("says the field was not on the page for a ticket link", () => {
    render(<PosterScan source="link" extracted={{ ...read, artist: null }} />);
    step();
    expect(value("artist").textContent).toBe("Not on the page");
  });

  it("calls onRevealed once, a moment after the last field shows", () => {
    const onRevealed = vi.fn();
    render(<PosterScan source="photo" extracted={read} onRevealed={onRevealed} />);
    for (let i = 0; i < 4; i++) step();
    expect(onRevealed).not.toHaveBeenCalled();
    step(POSTER_SCAN_HOLD_MS);
    expect(onRevealed).toHaveBeenCalledTimes(1);
    step(POSTER_SCAN_HOLD_MS * 5);
    expect(onRevealed).toHaveBeenCalledTimes(1);
  });

  it("starts over when a new reading begins", () => {
    const { rerender } = render(<PosterScan source="photo" extracted={read} />);
    for (let i = 0; i < 4; i++) step();
    rerender(<PosterScan source="photo" extracted={null} />);
    expect(value("artist").textContent).toBe("");
    expect(card().getAttribute("aria-busy")).toBe("true");
  });

  it("announces the reading from a short status line that is on the page before its text", () => {
    render(<PosterScan source="photo" extracted={null} />);
    const status = screen.getByRole("status");
    expect(status.textContent).toBe("");
    expect(within(status).queryByRole("heading")).toBeNull();
    expect(status.closest("[aria-busy='true']")).toBeNull();
    step(POSTER_SCAN_ANNOUNCE_MS);
    expect(status.textContent).toBe("Reading your poster");
  });

  it("announces once more when every field is shown", () => {
    const { rerender } = render(<PosterScan source="link" extracted={null} />);
    step(POSTER_SCAN_ANNOUNCE_MS);
    rerender(<PosterScan source="link" extracted={read} />);
    step();
    expect(screen.getByRole("status").textContent).toBe("Reading the ticket page");
    for (let i = 0; i < 3; i++) step();
    expect(screen.getByRole("status").textContent).toBe("Finished reading the ticket page");
  });

  it("tells screen readers which fields are still being read", () => {
    const { rerender } = render(<PosterScan source="photo" extracted={null} />);
    expect(screen.getAllByText("Reading…")).toHaveLength(4);
    rerender(<PosterScan source="photo" extracted={read} />);
    step();
    expect(screen.getAllByText("Reading…")).toHaveLength(3);
  });

  it("shows every field at once when the fan prefers reduced motion", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("reduce") }));
    render(<PosterScan source="photo" extracted={read} />);
    step(1);
    expect(value("venue").textContent).toBe("KSPO DOME");
  });

  it("scans the poster image when there is one", () => {
    const { container } = render(<PosterScan source="link" imageSrc="https://example.test/poster.jpg" extracted={null} />);
    const images = container.querySelectorAll("img");
    expect(images.length).toBeGreaterThan(0);
    for (const img of images) expect(img.getAttribute("src")).toBe("https://example.test/poster.jpg");
  });

  it("falls back to the blank poster when the image will not load", () => {
    const { container } = render(<PosterScan source="link" imageSrc="https://example.test/broken.jpg" extracted={null} />);
    fireEvent.error(container.querySelector("img")!);
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByTestId("poster-scan-placeholder")).toBeTruthy();
  });
});
