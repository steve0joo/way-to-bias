import type { KoText, LineRef, Route, RouteCriterion, RouteStep } from "@/types/contracts";

export const CRITERION_LABELS: Record<RouteCriterion, string> = {
  fastest: "Fastest",
  fewest_transfers: "Fewest transfers",
  least_walking: "Least walking",
};

const won = new Intl.NumberFormat("en-US");

export function fareLabel(fare: Route["summary"]["fareWon"]): string | null {
  if (!fare) return null;
  return fare.min === fare.max ? `₩${won.format(fare.min)}` : `₩${won.format(fare.min)}–${won.format(fare.max)}`;
}

export function transfersLabel(transfers: number): string {
  return transfers === 1 ? "1 transfer" : `${transfers} transfers`;
}

export function shortVenueName(nameEn: string): string {
  return nameEn.replace(/\s*\(.*\)\s*$/, "");
}

export function known(step: RouteStep, field: keyof RouteStep): boolean {
  return !step.dataGaps.includes(field);
}

export type Leg = { kind: "walk" } | { kind: "subway"; line: LineRef } | { kind: "bus"; names: string[] };

function busNames(steps: RouteStep[], index: number): string[] {
  const step = steps[index];
  const previous = steps[index - 1];
  const buses = step.buses ?? (previous?.kind === "bus_board" ? previous.buses : undefined) ?? [];
  return buses.map((bus) => bus.name);
}

export function routeLegs(route: Route): Leg[] {
  const legs: Leg[] = [];
  route.steps.forEach((step, index) => {
    const last = legs.at(-1);
    if (step.kind === "walk" || step.kind === "transfer") {
      if (last?.kind !== "walk") legs.push({ kind: "walk" });
    } else if (step.kind === "ride" && step.line) {
      legs.push({ kind: "subway", line: step.line });
    } else if (step.kind === "bus_ride") {
      legs.push({ kind: "bus", names: busNames(route.steps, index) });
    }
  });
  return legs;
}

export type TimelineNode = {
  kind: "place" | "line" | "bus" | "end";
  title: string;
  titleKo?: string;
  sub?: string;
  line?: LineRef;
};

function walkSub(step: RouteStep): string {
  const distance = step.walkMeters !== undefined ? ` about ${step.walkMeters} m` : step.walkMinutes !== undefined ? ` about ${step.walkMinutes} min` : "";
  const exit = step.exitNo !== undefined && known(step, "exitNo") ? ` to Exit ${step.exitNo}` : "";
  return `Walk${distance}${exit}`;
}

function rideSub(step: RouteStep): string | undefined {
  const stops = step.stopsTotal !== undefined && known(step, "stopsTotal") ? `${step.stopsTotal} stops` : null;
  const to = step.alightAt ? `to ${step.alightAt.en}` : null;
  return [stops, to].filter(Boolean).join(" ") || undefined;
}

function trainDestination(steps: RouteStep[], index: number): KoText | undefined {
  if (steps[index].trainDestination) return steps[index].trainDestination;
  for (let i = index - 1; i >= 0 && steps[i].kind !== "ride"; i -= 1) {
    if (steps[i].kind === "board") return steps[i].trainDestination;
  }
  return undefined;
}

export function routeTimeline(route: Route, destinationEn: string): TimelineNode[] {
  const { steps } = route;
  const nodes: TimelineNode[] = [{ kind: "place", title: route.origin.label }];
  let alighted: KoText | undefined;

  steps.forEach((step, index) => {
    const last = nodes[nodes.length - 1];
    if (step.kind === "walk") {
      if (last.kind === "place" && last.sub === undefined) last.sub = walkSub(step);
      else nodes.push({ kind: "place", title: alighted?.en ?? "Get off", sub: walkSub(step) });
    } else if (step.kind === "ride" && step.line) {
      const destination = trainDestination(steps, index);
      nodes.push({
        kind: "line",
        line: step.line,
        title: destination ? `For ${destination.en}` : step.line.name.en,
        titleKo: destination ? `${destination.ko}행` : undefined,
        sub: rideSub(step),
      });
      alighted = step.alightAt;
    } else if (step.kind === "bus_ride") {
      const names = busNames(steps, index);
      nodes.push({ kind: "bus", title: names.length > 0 ? `Bus ${names.join(" or ")}` : "Bus", sub: rideSub(step) });
      alighted = step.alightAt;
    } else if (step.kind === "transfer") {
      const at = step.station ?? alighted;
      nodes.push({ kind: "place", title: at ? `Transfer at ${at.en}` : "Transfer", sub: walkSub(step) });
    } else if (step.kind === "exit") {
      const at = step.station ?? alighted;
      const exit = step.exitNo !== undefined && known(step, "exitNo") ? `Exit ${step.exitNo}` : null;
      nodes.push({ kind: "place", title: [at?.en, exit].filter(Boolean).join(", ") || "Leave the station" });
    }
  });

  nodes.push({ kind: "end", title: destinationEn });
  return nodes;
}
