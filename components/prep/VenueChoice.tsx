import { useId } from "react";
import type { Venue, VenueId } from "@/types/contracts";

export function VenueChoice({
  legend,
  venues,
  selectedId,
  onSelect,
}: {
  legend: string;
  venues: Venue[];
  selectedId: VenueId | null;
  onSelect(id: VenueId): void;
}) {
  const legendId = useId();
  const groupName = useId();
  return (
    <div
      role="radiogroup"
      aria-labelledby={legendId}
      className="flex flex-col gap-gutter-lg"
    >
      <p id={legendId} className="font-billboard text-billboard uppercase">
        {legend}
      </p>
      {venues.map((venue) => {
        const selected = venue.id === selectedId;
        return (
          <label
            key={venue.id}
            className={`flex min-h-touch cursor-pointer items-start gap-gutter-md rounded-lg border-2 p-gutter-lg transition-colors duration-120 ease-out has-focus-visible:[outline-style:auto] ${
              selected ? "border-primary" : "border-primary/20"
            }`}
          >
            <span className="flex h-[1lh] shrink-0 items-center text-display-md-mobile">
              <input
                type="radio"
                name={groupName}
                value={venue.id}
                checked={selected}
                onChange={() => onSelect(venue.id)}
                className="size-5 accent-primary"
              />
            </span>
            <span className="flex flex-col gap-gutter-xs">
              <span className="text-display-md-mobile font-bold leading-tight">
                {venue.name.en}
              </span>
              <span lang="ko" className="font-ko text-title-lg font-bold">
                {venue.name.ko}
              </span>
              <span className="text-body-sm">
                {venue.address.en}
              </span>
            </span>
          </label>
        );
      })}
    </div>
  );
}
