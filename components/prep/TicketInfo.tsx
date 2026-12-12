import { useId } from "react";
import { FieldLegend, FieldSet } from "@/components/ui/Field";
import { Separator } from "@/components/ui/Separator";
import { CheckCircleIcon } from "@/components/ui/icons";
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
      <div className="flex flex-col gap-gutter-sm">
        {options.map((o) => {
          const checked = o.value === selected;
          return (
            <label
              key={String(o.value)}
              data-slot="choice-card"
              data-state={checked ? "checked" : "unchecked"}
              className={`flex min-h-touch cursor-pointer items-center justify-between gap-gutter-md rounded-lg border-2 px-gutter-lg py-gutter-sm transition-[background-color,border-color,scale] duration-120 ease-out active:scale-98 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary ${
                checked ? "border-primary bg-secondary-container" : "border-outline-variant bg-surface hover:border-primary/40"
              }`}
            >
              <input type="radio" name={name} checked={checked} onChange={() => onSelect(o.value)} className="sr-only" />
              <span className="flex flex-col">
                <span className={`text-body-md text-on-surface ${checked ? "font-semibold" : ""}`}>{o.label}</span>
                {o.hint && <span className="text-body-sm text-on-surface-variant">{o.hint}</span>}
              </span>
              {checked && (
                <span data-slot="choice-check" aria-hidden="true" className="shrink-0 text-primary">
                  <CheckCircleIcon className="size-6" />
                </span>
              )}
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
