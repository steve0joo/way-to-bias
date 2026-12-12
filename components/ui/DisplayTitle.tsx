import type { ReactNode } from "react";

export function DisplayTitle({
  as: Heading = "h1",
  className = "",
  children,
}: {
  as?: "h1" | "h2";
  className?: string;
  children: ReactNode;
}) {
  return <Heading className={`font-billboard text-billboard uppercase ${className}`}>{children}</Heading>;
}
