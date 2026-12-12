import type { ComponentProps } from "react";

type Variant = "default" | "separator" | "border";

const variants: Record<Variant, string> = {
  default: "",
  separator:
    "before:mr-gutter-xs before:h-px before:min-w-0 before:flex-1 before:bg-outline-variant after:ml-gutter-xs after:h-px after:min-w-0 after:flex-1 after:bg-outline-variant",
  border: "border-b border-outline-variant pb-gutter-sm",
};

export function Marker({ variant = "default", className = "", ...props }: ComponentProps<"div"> & { variant?: Variant }) {
  return (
    <div
      data-slot="marker"
      data-variant={variant}
      className={`group/marker relative flex w-full items-center gap-gutter-sm text-left text-label-md text-on-surface-variant ${variants[variant]} ${className}`}
      {...props}
    />
  );
}

export function MarkerIcon({ className = "", ...props }: ComponentProps<"span">) {
  return <span data-slot="marker-icon" aria-hidden="true" className={`shrink-0 ${className}`} {...props} />;
}

export function MarkerContent({ className = "", ...props }: ComponentProps<"span">) {
  return (
    <span
      data-slot="marker-content"
      className={`min-w-0 break-words group-data-[variant=separator]/marker:flex-none group-data-[variant=separator]/marker:text-center ${className}`}
      {...props}
    />
  );
}
