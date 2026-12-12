import type { ComponentProps } from "react";

type Variant = "default" | "muted" | "outline";

const variants: Record<Variant, string> = {
  default: "max-w-[80%] *:data-[slot=bubble-content]:bg-primary-container *:data-[slot=bubble-content]:text-on-primary-container",
  muted: "w-full max-w-full *:data-[slot=bubble-content]:bg-surface-low *:data-[slot=bubble-content]:text-on-surface",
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
      className={`max-w-full min-w-0 overflow-hidden rounded-lg border border-transparent px-gutter-lg py-gutter-md text-body-md break-words ${className}`}
      {...props}
    />
  );
}
