import type { ReactNode } from "react";

export function DisplayTitle({
  as: Heading = "h1",
  id,
  className = "",
  children,
}: {
  as?: "h1" | "h2";
  id?: string;
  className?: string;
  children: ReactNode;
}) {
  return <Heading id={id} className={`font-billboard text-billboard uppercase ${className}`}>{children}</Heading>;
}
