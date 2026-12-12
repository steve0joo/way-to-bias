import { useId } from "react";
import { FieldLegend, FieldSet } from "@/components/ui/Field";
import { Separator } from "@/components/ui/Separator";
import type { FanProfile, SeatType } from "@/types/contracts";

type Option<T> = { value: T; label: string; hint?: string };

const SEATS: Option<SeatType>[] = [
  { value: "standing", label: "Standing", hint: "No assigned seat" },
  { value: "reserved", label: "Reserved seat", hint: "Seat number on your ticket" },
  { value: "unknown", label: "Not sure" },
];
const GOODS: Option<boolean>[] = [
  { value: true, label: "I pre-ordered MD" },
  { value: false, label: "No pre-order" },
];

function OptionGroup<T extends string | boolean>({
  name,
  question,
  options,
  selected,
  onSelect,
}: {
  name: string;
  question: string;
  options: Option<T>[];
  selected: T | null;
  onSelect(value: T): void;
}) {
  return (
    <FieldSet role="radiogroup">
      <FieldLegend>{question}</FieldLegend>
      <div className="flex flex-col divide-y divide-outline-variant overflow-hidden rounded-lg border border-outline-variant">
        {options.map((o) => {
          const checked = o.value === selected;
          return (
            <label
              key={String(o.value)}
              className={`flex min-h-touch cursor-pointer items-center px-gutter-lg py-gutter-sm transition-colors duration-120 ease-out has-focus-visible:[outline-style:auto] ${
                checked ? "bg-secondary-container" : "bg-surface"
              }`}
            >
              <span className="flex items-start gap-gutter-md">
                <span className="flex h-[1lh] shrink-0 items-center text-body-md">
                  <input
                    type="radio"
                    name={name}
                    checked={checked}
                    onChange={() => onSelect(o.value)}
                    className="size-5 accent-primary"
                  />
                </span>
                <span className="flex flex-col">
                  <span className={`text-body-md text-on-surface ${checked ? "font-semibold" : ""}`}>{o.label}</span>
                  {o.hint && <span className="text-body-sm text-on-surface-variant">{o.hint}</span>}
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </FieldSet>
  );
}

export function TicketInfo({
  profile,
  onChange,
}: {
  profile: FanProfile;
  onChange(p: FanProfile): void;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-section">
      <OptionGroup
        name={`${id}-seat`}
        question="What kind of ticket do you have?"
        options={SEATS}
        selected={profile.seat}
        onSelect={(seat) => onChange({ ...profile, seat })}
      />
      <Separator />
      <OptionGroup
        name={`${id}-goods`}
        question="Did you pre-order MD (merchandise)?"
        options={GOODS}
        selected={profile.goodsPreordered}
        onSelect={(goodsPreordered) => onChange({ ...profile, goodsPreordered })}
      />
    </div>
  );
}
