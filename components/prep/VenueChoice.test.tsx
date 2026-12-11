import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { VENUES } from "@/lib/venues";
import { VenueChoice } from "./VenueChoice";

afterEach(cleanup);

describe("VenueChoice", () => {
  it("shows each venue as a radio card with English name, Korean name and address under the question", () => {
    render(<VenueChoice legend="Which venue is it?" venues={VENUES} selectedId={null} onSelect={vi.fn()} />);
    const group = screen.getByRole("radiogroup", { name: "Which venue is it?" });
    expect(group).toBeTruthy();
    expect(screen.getAllByRole("radio")).toHaveLength(VENUES.length);
    for (const v of VENUES) {
      const radio = screen.getByRole("radio", { name: (n) => n.includes(v.name.en) });
      expect(radio.closest("label")?.textContent).toContain(v.name.ko);
      expect(radio.closest("label")?.textContent).toContain(v.address.en);
    }
  });

  it("marks only the selected venue as checked", () => {
    render(<VenueChoice legend="Which venue is it?" venues={VENUES} selectedId={VENUES[1].id} onSelect={vi.fn()} />);
    const radios = screen.getAllByRole("radio") as HTMLInputElement[];
    expect(radios.map((r) => r.checked)).toEqual([false, true]);
  });

  it("reports the venue the fan picks", () => {
    const onSelect = vi.fn();
    render(<VenueChoice legend="Which venue is it?" venues={VENUES} selectedId={null} onSelect={onSelect} />);
    fireEvent.click(screen.getByRole("radio", { name: (n) => n.includes(VENUES[0].name.en) }));
    expect(onSelect).toHaveBeenCalledWith(VENUES[0].id);
  });
});
