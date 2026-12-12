import type { HTMLAttributes } from "react";

type Tone = "filled" | "outline";

const tones: Record<Tone, string> = {
  filled: "bg-surface-low",
  outline: "border border-outline-variant bg-surface",
};

export function Card({ tone = "filled", className = "", ...props }: HTMLAttributes<HTMLDivElement> & { tone?: Tone }) {
  return <div data-slot="card" data-tone={tone} className={`rounded-lg p-section text-on-surface ${tones[tone]} ${className}`} {...props} />;
}

export function CardHeader({ className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div data-slot="card-header" className={`flex flex-col gap-gutter-xs ${className}`} {...props} />;
}

export function CardTitle({ as: Title = "h2", className = "", ...props }: HTMLAttributes<HTMLHeadingElement> & { as?: "h2" | "h3" | "p" }) {
  return <Title data-slot="card-title" className={`text-title-md font-semibold leading-tight text-on-surface ${className}`} {...props} />;
}

export function CardDescription({ className = "", ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p data-slot="card-description" className={`text-body-sm text-on-surface-variant ${className}`} {...props} />;
}

export function CardContent({ className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div data-slot="card-content" className={className} {...props} />;
}

export function CardFooter({ className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div data-slot="card-footer" className={`flex items-center gap-gutter-sm ${className}`} {...props} />;
}
