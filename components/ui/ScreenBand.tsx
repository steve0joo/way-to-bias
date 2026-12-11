import type { HTMLAttributes } from "react";

type Tone = "lime" | "tint" | "candy" | "papaya" | "crimson" | "aubergine";
type Round = "none" | "top" | "bottom" | "all";

const tones: Record<Tone, string> = {
  lime: "bg-band-lime text-on-band-lime",
  tint: "bg-band-tint text-on-band-tint",
  candy: "bg-band-candy text-on-band-candy",
  papaya: "bg-band-papaya text-on-band-papaya",
  crimson: "bg-band-crimson text-on-band-crimson",
  aubergine: "bg-band-aubergine text-on-band-aubergine",
};

const rounds: Record<Round, string> = {
  none: "",
  top: "rounded-t-screen",
  bottom: "rounded-b-screen",
  all: "rounded-xl",
};

export function ScreenBand({
  tone = "lime",
  round = "none",
  className = "",
  ...props
}: HTMLAttributes<HTMLDivElement> & { tone?: Tone; round?: Round }) {
  return <div data-tone={tone} className={`p-section ${tones[tone]} ${rounds[round]} ${className}`} {...props} />;
}
