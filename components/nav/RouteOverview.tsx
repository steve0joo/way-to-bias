import type { CSSProperties, ReactNode } from "react";
import type { Route } from "@/types/contracts";
import { Button } from "@/components/ui/Button";
import { lineMark } from "./LineBullet";
import { fareLabel, routeTimeline, transfersLabel, type TimelineNode } from "./routeSummary";

const NODE_BASE = "absolute start-0 top-0 flex size-section items-center justify-center rounded-full text-label-md font-semibold leading-none";

function NodeMark({ node }: { node: TimelineNode }) {
  if (node.kind === "line" && node.line) {
    return (
      <span data-testid={`leg-line-${node.line.id}`} aria-hidden="true" className={`${NODE_BASE} text-surface`} style={{ backgroundColor: node.line.color }}>
        {lineMark(node.line)}
      </span>
    );
  }
  if (node.kind === "end" || node.kind === "bus") return <span aria-hidden="true" className={`${NODE_BASE} bg-primary`} />;
  return <span aria-hidden="true" className={`${NODE_BASE} border-4 border-primary bg-surface`} />;
}

function Leg({ node, last }: { node: TimelineNode; last: boolean }) {
  const solid = node.kind === "line" || node.kind === "bus";
  const railStyle = node.line ? ({ borderColor: node.line.color } as CSSProperties) : undefined;
  return (
    <li className={`relative ps-10 ${last ? "" : "min-h-16 pb-gutter-md"}`}>
      {!last && (
        <span
          aria-hidden="true"
          className={`absolute bottom-0 start-gutter-md top-section -translate-x-1/2 ${solid ? "border-s-4 border-primary" : "border-s-4 border-dotted border-outline"}`}
          style={railStyle}
        />
      )}
      <NodeMark node={node} />
      <b className="block text-title-md font-medium leading-snug">
        {node.title}
        {node.titleKo && (
          <>
            {" "}
            <span lang="ko" className="font-ko text-body-md font-medium opacity-75">{node.titleKo}</span>
          </>
        )}
      </b>
      {node.sub && <span className="block text-body-md">{node.sub}</span>}
    </li>
  );
}

export function RouteOverview({
  route,
  destinationEn,
  map,
  onStart,
  onBack,
}: {
  route: Route;
  destinationEn: string;
  map: ReactNode;
  onStart(): void;
  onBack(): void;
}) {
  const { summary } = route;
  const fare = fareLabel(summary.fareWon);
  const nodes = routeTimeline(route, destinationEn);
  return (
    <div className="flex h-full flex-col bg-band-tint">
      <div className="relative isolate min-h-0 flex-1">{map}</div>
      <div className="relative -mt-section flex max-h-3/5 flex-col gap-gutter-xl rounded-t-screen bg-surface p-section">
        <div className="flex items-end justify-between gap-gutter-md">
          <h1 className="font-billboard text-billboard-lg uppercase">{`${summary.totalMinutes} min`}</h1>
          <ul className="text-end text-body-md font-medium">
            <li>{transfersLabel(summary.transfers)}</li>
            <li>{`${summary.walkMeters} m walk`}</li>
            {fare && <li>{`${fare} by card`}</li>}
          </ul>
        </div>
        <ol aria-label="Route" className="min-h-0 flex-1 overflow-y-auto">
          {nodes.map((node, index) => (
            <Leg key={index} node={node} last={index === nodes.length - 1} />
          ))}
        </ol>
        <nav aria-label="Route" className="flex gap-gutter-sm">
          <Button variant="secondary" size="lg" onClick={onBack}>
            Back
          </Button>
          <Button size="lg" className="flex-1" onClick={onStart}>
            Start
          </Button>
        </nav>
      </div>
    </div>
  );
}
