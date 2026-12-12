import type { ComponentProps } from "react";

type Variant = "default" | "muted" | "outline";

const variants: Record<Variant, string> = {
  default: "max-w-[80%] *:data-[slot=bubble-content]:bg-primary-container *:data-[slot=bubble-content]:text-on-primary-container",
  muted: "max-w-full *:data-[slot=bubble-content]:bg-surface-low *:data-[slot=bubble-content]:text-on-surface",
  outline: "max-w-full *:data-[slot=bubble-content]:border-outline-variant *:data-[slot=bubble-content]:bg-surface *:data-[slot=bubble-content]:text-on-surface",
};

export function BubbleGroup({ className = "", ...props }: ComponentProps<"div">) {
  return <div data-slot="bubble-group" className={`flex min-w-0 flex-col gap-gutter-xs ${className}`} {...props} />;
}

export function Bubble({ variant = "default", className = "", ...props }: ComponentProps<"div"> & { variant?: Variant }) {
  return (
    <div
      data-slot="bubble"
      data-variant={variant}
      className={`group/bubble relative flex w-fit min-w-0 flex-col gap-gutter-xs group-data-[align=end]/message:self-end ${variants[variant]} ${className}`}
      {...props}
    />
  );
}

export function BubbleContent({ className = "", ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="bubble-content"
      className={`w-fit max-w-full min-w-0 overflow-hidden rounded-xl border border-transparent px-gutter-md py-gutter-sm text-body-md break-words ${className}`}
      {...props}
    />
  );
}
