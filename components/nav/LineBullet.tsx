import type { LineRef } from "@/types/contracts";

export function lineMark(line: LineRef): string {
  return /^\d+$/.test(line.id) ? line.id : line.name.ko.charAt(0);
}

export function LineBullet({ line, inverted = false }: { line: LineRef; inverted?: boolean }) {
  return (
    <span
      data-testid={`line-${line.id}`}
      aria-hidden="true"
      className={`inline-flex size-gutter-xl shrink-0 items-center justify-center rounded-full text-label-md font-semibold leading-none ${inverted ? "bg-surface" : "text-surface"}`}
      style={inverted ? { color: line.color } : { backgroundColor: line.color }}
    >
      {lineMark(line)}
    </span>
  );
}
