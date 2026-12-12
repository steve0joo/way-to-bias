import type { HTMLAttributes } from "react";

type Orientation = "vertical" | "horizontal";

const JOINED = "*:rounded-none *:focus-visible:relative *:focus-visible:z-10";

const orientations: Record<Orientation, string> = {
  vertical: "flex-col *:first:rounded-t-lg *:last:rounded-b-lg *:not-first:border-t-0",
  horizontal: "flex-row *:flex-1 *:first:rounded-s-lg *:last:rounded-e-lg *:not-first:border-s-0",
};

export function ButtonGroup({
  orientation = "vertical",
  className = "",
  ...props
}: HTMLAttributes<HTMLDivElement> & { orientation?: Orientation }) {
  return (
    <div
      role="group"
      data-slot="button-group"
      data-orientation={orientation}
      className={`flex ${JOINED} ${orientations[orientation]} ${className}`}
      {...props}
    />
  );
}
