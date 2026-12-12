import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import routeJson from "@/mocks/route.gwanghwamun-kspo.json";
import transferJson from "@/mocks/route.transfer.json";
import busJson from "@/mocks/route.bus.json";
import type { Route, RouteStep } from "@/types/contracts";
import { StepScene, sceneKindOf, sceneSigns } from "./StepScene";
import { fitFontSize, fitLabel } from "./fitText";

const steps = (routeJson as Route).steps;
const transferSteps = (transferJson as Route).steps;
const busSteps = (busJson as Route).steps;
const of = (list: RouteStep[], kind: RouteStep["kind"]) => list.find((step) => step.kind === kind)!;

afterEach(cleanup);

function renderScene(step: RouteStep, view: "map" | "scene" = "scene") {
  const onView = vi.fn();
  render(<StepScene step={step} view={view} onView={onView} map={<div data-testid="map" />} />);
  return onView;
}

describe("StepScene fit", () => {
  it("shrinks the drawing to the room left under the signs and keeps it on the floor", () => {
    renderScene(of(steps, "board"));
    const art = screen.getByTestId("scene-art");
    expect(art.getAttribute("preserveAspectRatio")).toBe("xMidYMax meet");
    expect(art.classList).toContain("min-h-0");
    expect(art.classList).toContain("flex-1");
    expect(art.classList).not.toContain("h-auto");
  });

  it("fills the width edge to edge instead of floating as a rounded card", () => {
    renderScene(of(steps, "board"));
    expect(screen.getByRole("figure").classList).not.toContain("rounded-xl");
  });
});

describe("sceneKindOf", () => {
  it("picks one drawing per step kind and none for walking and arriving", () => {
    expect(steps.map(sceneKindOf)).toEqual([null, "entrance", "machine", "gate", "platform", "board", "ride", "exit", null, null]);
    expect(sceneKindOf(of(transferSteps, "transfer"))).toBe("transfer");
    expect(busSteps.map(sceneKindOf)).toEqual([null, "busStop", "machine", "busBoard", "busRide", null, null]);
  });
});

describe("fitLabel", () => {
  it("keeps a name that fits the width", () => {
    expect(fitLabel("Olympic Park", 13, 145)).toBe("Olympic Park");
    expect(fitLabel("올림픽공원역", 10.5, 145)).toBe("올림픽공원역");
  });

  it("cuts a long name with an ellipsis so it stays within the width", () => {
    const en = fitLabel("Pungnap-dong Geukdong · Ssangyong Apt.", 13, 145);
    expect(en.endsWith("…")).toBe(true);
    expect(en.length).toBeLessThan("Pungnap-dong Geukdong · Ssangyong Apt.".length);
    expect(en.startsWith("Pungnap-dong")).toBe(true);
    expect(fitLabel("풍납동극동.쌍용아파트풍납동극동", 10.5, 145).endsWith("…")).toBe(true);
  });
});

describe("fitFontSize", () => {
  it("keeps the size when the text fits", () => {
    expect(fitFontSize("341", 13, 46)).toBe(13);
  });

  it("shrinks the size so a long bus number stays inside its plate", () => {
    const size = fitFontSize("9401-1(급행)", 13, 46);
    expect(size).toBeLessThan(13);
    expect(fitLabel("9401-1(급행)", size, 46)).toBe("9401-1(급행)");
  });
});

describe("sceneSigns", () => {
  it("draws the station sign once with the exit number in its own box", () => {
    expect(sceneSigns(steps[0])).toEqual([
      { en: "Gwanghwamun Station", ko: "광화문역", size: "lg", tone: "ink", exitNo: "2" },
    ]);
  });
  it("puts the line number on the gate sign instead of repeating the line name", () => {
    const [sign, ...rest] = sceneSigns(of(steps, "fare_gate"));
    expect(sign).toMatchObject({ en: "Platforms", ko: "타는 곳", line: { id: "5" } });
    expect(rest).toEqual([]);
  });
  it("marks the signs to follow and the one to avoid at a choice point", () => {
    const signs = sceneSigns(of(steps, "platform_direction"));
    expect(signs.map((sign) => [sign.en, sign.mark, sign.tone, sign.size])).toEqual([
      ["Toward Macheon", "yes", "ink", "lg"],
      ["Toward Jongno 3-ga", "yes", "ink", "sm"],
      ["Toward Banghwa", "no", "avoid", "sm"],
    ]);
  });
  it("uses the yellow way-out plate on an exit step", () => {
    expect(sceneSigns(of(steps, "exit"))[0]).toMatchObject({ en: "Way out", tone: "exit", exitNo: "3" });
  });
  it("leaves the exit number out when the route does not know it", () => {
    const step: RouteStep = { ...of(steps, "exit"), exitNo: undefined, dataGaps: ["exitNo"] };
    expect(sceneSigns(step)[0].exitNo).toBeUndefined();
  });
  it("lists every bus that works as its own sign", () => {
    expect(sceneSigns(of(busSteps, "bus_board")).map((sign) => [sign.en, sign.mark])).toEqual([
      ["301", "yes"],
      ["3412", "yes"],
    ]);
  });
  it("shows a name once when the Korean and English are the same", () => {
    const signs = sceneSigns(steps[8]);
    expect(signs.find((sign) => sign.en === "KSPO DOME")?.ko).toBeUndefined();
  });
});

describe("StepScene", () => {
  it("shows the drawing for the step with English above Korean on the sign", () => {
    renderScene(of(steps, "fare_gate"));
    expect(screen.getByTestId("scene-art").getAttribute("data-scene")).toBe("gate");
    const sign = within(screen.getByRole("list", { name: "Signs to look for" })).getByRole("listitem");
    expect(sign.textContent).toBe("5Platforms타는 곳");
  });
  it("draws the follow and avoid marks as large drawn icons sized to their sign", () => {
    renderScene(of(steps, "board"));
    const marks = [...screen.getAllByText("Follow"), ...screen.getAllByText("Not this way")].map((label) => label.parentElement as HTMLElement);
    const sizes = marks.map((mark) => mark.className.split(" ").find((cls) => cls.startsWith("size-")));
    expect(sizes).toEqual(["size-10", ...Array(marks.length - 1).fill("size-7.5")]);
    for (const mark of marks) {
      expect(mark.querySelector("svg[aria-hidden='true']")).toBeTruthy();
      expect(mark.textContent).not.toMatch(/[✓✕]/);
      expect(mark.className).not.toMatch(/\bp-gutter/);
    }
  });

  it("keeps the first sign largest and draws the other signs one step smaller", () => {
    renderScene(of(steps, "board"));
    const [first, ...rest] = screen.getAllByRole("listitem");
    const en = (plate: HTMLElement) => plate.querySelector("span.font-bold") as HTMLElement;
    const ko = (plate: HTMLElement) => plate.querySelector("[lang='ko']") as HTMLElement;
    expect(en(first).className).toContain("text-sign");
    expect(ko(first).className).toContain("text-title-lg");
    expect(rest.length).toBeGreaterThan(0);
    for (const plate of rest) {
      expect(en(plate).className).toContain("text-title-lg");
      expect(ko(plate).className).toContain("text-body-md");
      expect(plate.className).toContain("py-gutter-sm");
    }
  });

  it("paints the drawing with the line colour from the route", () => {
    renderScene(of(steps, "board"));
    expect(screen.getByTestId("scene-art").style.getPropertyValue("--line")).toBe("#996CAC");
  });
  it("writes the exit number, the stop count and the bus numbers into the drawing", () => {
    renderScene(of(steps, "exit"));
    expect(screen.getByTestId("scene-art").textContent).toContain("3");
    cleanup();
    renderScene(of(steps, "ride"));
    expect(screen.getByTestId("scene-art").textContent).toContain("17 stops");
    expect(screen.getByTestId("scene-art").textContent).toContain("Olympic Park");
    cleanup();
    renderScene(of(busSteps, "bus_board"));
    expect(screen.getByTestId("scene-art").textContent).toContain("301");
    cleanup();
    renderScene(of(busSteps, "bus_stop"));
    expect(screen.getByTestId("scene-art").textContent).not.toMatch(/\d/);
  });
  it("keeps long start and end stop names from running into each other on the ride drawing", () => {
    const ride = of(busSteps, "bus_ride");
    renderScene({
      ...ride,
      station: { ko: "풍납동극동.쌍용아파트", en: "Pungnap-dong Geukdong · Ssangyong Apt." },
      alightAt: { ko: "올림픽공원역", en: "Olympic Park" },
    });
    const art = screen.getByTestId("scene-art").textContent ?? "";
    expect(art).not.toContain("Pungnap-dong Geukdong · Ssangyong Apt.");
    expect(art).toContain("…");
    expect(art).toContain("Olympic Park");
  });

  it("folds the signs into a thick line when pressed and opens them again from the line", () => {
    renderScene(of(steps, "platform_direction"));
    fireEvent.click(screen.getByRole("button", { name: "Hide signs" }));
    expect(screen.queryByRole("list", { name: "Signs to look for" })).toBeNull();
    const line = screen.getByRole("button", { name: "Show signs" });
    expect(line.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(line);
    expect(screen.getByRole("list", { name: "Signs to look for" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Hide signs" }).getAttribute("aria-expanded")).toBe("true");
  });

  it("lays the map under the whole frame so the folded line floats over it", () => {
    renderScene(of(steps, "platform_direction"), "map");
    expect(screen.getByRole("button", { name: "Show signs" })).toBeTruthy();
    const figure = screen.getByRole("figure", { name: "Map" });
    const mapLayer = screen.getByTestId("map").parentElement!;
    expect(mapLayer.parentElement).toBe(figure);
    expect(mapLayer.className).toContain("absolute inset-0");
  });

  it("hides the map behind the drawing so only the drawing's colour shows above it", () => {
    renderScene(of(steps, "ride"));
    expect(screen.getByTestId("map").parentElement!.className).toContain("invisible");
  });

  it("opens the signs again on the next step", () => {
    const onView = vi.fn();
    const { rerender } = render(
      <StepScene step={of(steps, "platform_direction")} view="scene" onView={onView} map={<div data-testid="map" />} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Hide signs" }));
    rerender(<StepScene step={of(steps, "board")} view="scene" onView={onView} map={<div data-testid="map" />} />);
    expect(screen.getByRole("list", { name: "Signs to look for" })).toBeTruthy();
  });

  it("keeps the signs above the drawing so a long sign never covers it", () => {
    renderScene(of(steps, "ride"));
    expect(screen.getByRole("list", { name: "Signs to look for" }).className).not.toContain("absolute");
    expect(screen.getByTestId("scene-art").getAttribute("class")).not.toContain("absolute");
  });

  it("puts only the first letter of a line without a number in the drawing's line circle", () => {
    const shinbundang = { id: "신분당선", name: { ko: "신분당선", en: "Shinbundang Line" }, color: "#D4003B" };
    renderScene({ ...of(steps, "station_entrance"), line: shinbundang });
    const art = screen.getByTestId("scene-art").textContent ?? "";
    expect(art).toContain("신");
    expect(art).not.toContain("신분당선");
  });

  it("shrinks a long bus number to fit its plate in the drawing", () => {
    renderScene({ ...of(busSteps, "bus_board"), buses: [{ name: "9401-1(급행)" }] } as RouteStep);
    const text = [...screen.getByTestId("scene-art").querySelectorAll("text")].find((t) => t.textContent === "9401-1(급행)")!;
    expect(Number(text.getAttribute("font-size"))).toBeLessThan(13);
  });

  it("shows both line numbers on the transfer drawing", () => {
    renderScene(of(transferSteps, "transfer"));
    const art = screen.getByTestId("scene-art");
    expect(art.textContent).toBe("65");
    expect(art.style.getPropertyValue("--line-from")).toBe("#CD7C2F");
  });
  it("shows the map instead of the drawing in map view with the signs folded into the line", () => {
    renderScene(of(steps, "fare_gate"), "map");
    expect(screen.queryByTestId("scene-art")).toBeNull();
    expect(screen.getByTestId("map")).toBeTruthy();
    expect(screen.queryByText("Platforms")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Show signs" }));
    expect(screen.getByText("Platforms")).toBeTruthy();
  });
  it("folds the signs when switching to Map and opens them again on You'll see", () => {
    const onView = vi.fn();
    const step = of(steps, "board");
    const { rerender } = render(<StepScene step={step} view="scene" onView={onView} map={<div data-testid="map" />} />);
    expect(screen.getByRole("list", { name: "Signs to look for" })).toBeTruthy();
    rerender(<StepScene step={step} view="map" onView={onView} map={<div data-testid="map" />} />);
    expect(screen.queryByRole("list", { name: "Signs to look for" })).toBeNull();
    expect(screen.getByRole("button", { name: "Show signs" })).toBeTruthy();
    rerender(<StepScene step={step} view="scene" onView={onView} map={<div data-testid="map" />} />);
    expect(screen.getByRole("list", { name: "Signs to look for" })).toBeTruthy();
  });
  it("keeps the signs open on a walking step, which only has the map", () => {
    renderScene(steps[0], "map");
    expect(screen.getByRole("list", { name: "Signs to look for" })).toBeTruthy();
  });
  it("switches between Map and You'll see", () => {
    const onView = renderScene(of(steps, "fare_gate"));
    expect(screen.getByRole("button", { name: "You'll see" }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Map" }));
    expect(onView).toHaveBeenCalledExactlyOnceWith("map");
  });
  it("has no view switch on a walking step, which only has the map", () => {
    renderScene(steps[0], "scene");
    expect(screen.queryByRole("button", { name: "You'll see" })).toBeNull();
    expect(screen.queryByTestId("scene-art")).toBeNull();
  });
});

describe("StepScene exit cue", () => {
  it("says what to do at the exit and writes the exit as a labelled plate", () => {
    renderScene(of(steps, "exit"));
    expect(screen.getByText("Leave through Exit 3")).toBeTruthy();
    const plate = screen.getByTestId("exit-plate");
    expect(plate.textContent).toBe("Exit3");
    expect(screen.getByText("3번 출구")).toBeTruthy();
  });

  it("says to enter at the exit while walking to the station", () => {
    renderScene(steps[0], "map");
    expect(screen.getByText("Enter at Exit 2")).toBeTruthy();
  });

  it("folds away with the signs on the map and comes back with them", () => {
    renderScene(of(steps, "exit"), "map");
    expect(screen.queryByText("Leave through Exit 3")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Show signs" }));
    expect(screen.getByText("Leave through Exit 3")).toBeTruthy();
  });

  it("says nothing about an exit whose number is unknown", () => {
    renderScene({ ...of(steps, "exit"), dataGaps: ["exitNo"] });
    expect(screen.queryByText(/through Exit/)).toBeNull();
    expect(screen.queryByTestId("exit-plate")).toBeNull();
  });
});
