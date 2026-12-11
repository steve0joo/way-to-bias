import type { HTMLAttributes } from "react";

export function Card({ className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`rounded-lg border border-outline-variant bg-surface-low p-section text-on-surface ${className}`}
      {...props}
    />
  );
}
