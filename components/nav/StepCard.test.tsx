import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import mockRoute from "@/mocks/route.gwanghwamun-kspo.json";
import mockBusRoute from "@/mocks/route.bus.json";
import type { Route, RouteStep } from "@/types/contracts";
import { StepCard } from "./StepCard";

const route = mockRoute as Route;
const total = route.steps.length;
const busRoute = mockBusRoute as Route;

function busStepById(id: string): RouteStep {
  const step = busRoute.steps.find((s) => s.id === id);
  if (!step) throw new Error(`missing mock bus step ${id}`);
  return step;
}

function stepById(id: string): RouteStep {
  const step = route.steps.find((s) => s.id === id);
  if (!step) throw new Error(`missing mock step ${id}`);
  return step;
}

function signChipWith(ko: string): HTMLElement {
  let element: HTMLElement | null = screen.getByText(ko);
  while (element && !/[✓✕]/.test(element.textContent ?? "")) element = element.parentElement;
  if (!element) throw new Error(`no sign chip with ${ko}`);
  return element;
}

afterEach(cleanup);

describe("StepCard", () => {
  describe("board step (s05)", () => {
    it("shows the step count and title", () => {
      render(<StepCard step={stepById("s05")} total={total} onCheckSign={() => {}} />);

      expect(screen.getByText("Step 6 of 10")).toBeTruthy();
      expect(screen.getByText("Board a train bound for 마천 Macheon")).toBeTruthy();
    });

    it("shows the follow chip with 마천행 and the avoid chip with 하남검단산행", () => {
      render(<StepCard step={stepById("s05")} total={total} onCheckSign={() => {}} />);

      const follow = signChipWith("마천행");
      expect(follow.textContent).toMatch(/^✓/);
      expect(follow.textContent).toContain("Bound for Macheon");

      const avoid = signChipWith("하남검단산행");
      expect(avoid.textContent).toMatch(/^✕/);
      expect(avoid.textContent).toContain("Bound for Hanam Geomdansan");
    });

    it("shows the next stop fact", () => {
      render(<StepCard step={stepById("s05")} total={total} onCheckSign={() => {}} />);

      expect(screen.getByText(/^Next stop:/).textContent).toBe("Next stop: 종로3가 Jongno 3-ga");
    });

    it("calls onCheckSign when Check a sign is pressed", () => {
      const onCheckSign = vi.fn();
      render(<StepCard step={stepById("s05")} total={total} onCheckSign={onCheckSign} />);

      fireEvent.click(screen.getByRole("button", { name: "Check a sign" }));

      expect(onCheckSign).toHaveBeenCalledTimes(1);
    });
  });

  it("shows the number of stops and no Check a sign button on a ride step (s06)", () => {
    render(<StepCard step={stepById("s06")} total={total} onCheckSign={() => {}} />);

    expect(screen.getByText("17 stops")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Check a sign" })).toBeNull();
  });

  it("shows the exit number on an exit step (s07)", () => {
    render(<StepCard step={stepById("s07")} total={total} onCheckSign={() => {}} />);

    expect(screen.getByText("Exit 3", { selector: "p" })).toBeTruthy();
    expect(screen.queryByText(/not available/)).toBeNull();
  });

  it("hides the exit number and asks staff when exitNo is a data gap", () => {
    const step: RouteStep = { ...stepById("s07"), dataGaps: ["exitNo"] };
    render(<StepCard step={step} total={total} onCheckSign={() => {}} />);

    expect(screen.queryByText("Exit 3", { selector: "p" })).toBeNull();
    const prompt = screen.getByText("Exit number not available. Ask staff:");
    const staffPhrase = screen.getByText("3번 출구가 어디예요?");
    expect(prompt.nextElementSibling?.contains(staffPhrase)).toBe(true);
  });

  it("names every missing fact in the data gap prompt", () => {
    const step: RouteStep = { ...stepById("s05"), dataGaps: ["trainDestination", "firstStop"] };
    render(<StepCard step={step} total={total} onCheckSign={() => {}} />);

    expect(screen.getByText("Train destination, Next stop not available. Ask staff:")).toBeTruthy();
    expect(screen.queryByText(/^Next stop:/)).toBeNull();
  });

  it("shows the staff phrase on a walk step (s00)", () => {
    render(<StepCard step={stepById("s00")} total={total} onCheckSign={() => {}} />);

    expect(screen.getByText("광화문역 2번 출구가 어디예요?")).toBeTruthy();
  });

  it("puts the parts in order: banner, instruction, facts, chips, staff phrase, check a sign", () => {
    const step: RouteStep = { ...stepById("s05"), dataGaps: ["toward"] };
    render(<StepCard step={step} total={total} onCheckSign={() => {}} />);

    const ordered = [
      screen.getByText("Step 6 of 10"),
      screen.getByText(step.instructionEn),
      screen.getByText(/^Next stop:/),
      screen.getByText("마천행"),
      screen.getByText("하남검단산행"),
      screen.getByText("Direction not available. Ask staff:"),
      screen.getByText("이 열차 올림픽공원역에 가나요?"),
      screen.getByRole("button", { name: "Check a sign" }),
    ];
    for (let i = 1; i < ordered.length; i++) {
      expect(ordered[i - 1].compareDocumentPosition(ordered[i]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
  });

  describe("bus steps", () => {
    const busTotal = busRoute.steps.length;

    it("shows each bus number once on the bus_board card (s03) when lookFor en equals ko", () => {
      render(<StepCard step={busStepById("s03")} total={busTotal} onCheckSign={() => {}} />);

      expect(screen.getAllByText("301")).toHaveLength(1);
      expect(screen.getAllByText("3412")).toHaveLength(1);
    });

    it("hides the number of stops on the bus_stop (s01) and bus_board (s03) cards", () => {
      for (const id of ["s01", "s03"]) {
        render(<StepCard step={busStepById(id)} total={busTotal} onCheckSign={() => {}} />);
        expect(screen.queryByText("24 stops")).toBeNull();
        cleanup();
      }
    });

    it("shows the number of stops on the bus_ride card (s04)", () => {
      render(<StepCard step={busStepById("s04")} total={busTotal} onCheckSign={() => {}} />);

      expect(screen.getByText("24 stops")).toBeTruthy();
    });

    it("does not show the Kakao bus type on bus cards", () => {
      for (const id of ["s03", "s04"]) {
        render(<StepCard step={busStepById(id)} total={busTotal} onCheckSign={() => {}} />);
        expect(screen.queryByText(/간선|지선/)).toBeNull();
        cleanup();
      }
    });
  });
});
