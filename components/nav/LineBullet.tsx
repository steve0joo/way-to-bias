import type { LineRef } from "@/types/contracts";

export function LineBullet({ line, inverted = false }: { line: LineRef; inverted?: boolean }) {
  return (
    <span
      data-testid={`line-${line.id}`}
      aria-hidden="true"
      className={`inline-flex size-gutter-xl shrink-0 items-center justify-center rounded-full text-label-md font-semibold leading-none ${inverted ? "bg-surface" : "text-surface"}`}
      style={inverted ? { color: line.color } : { backgroundColor: line.color }}
    >
      {line.id}
    </span>
  );
}
