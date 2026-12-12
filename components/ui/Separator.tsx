import type { ComponentProps } from "react";

export function Separator({ className = "", ...props }: ComponentProps<"div">) {
  return <div data-slot="separator" role="none" className={`h-px w-full shrink-0 bg-outline-variant ${className}`} {...props} />;
}
