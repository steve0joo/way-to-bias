import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "outline" | "tonal" | "inverse";
type Size = "xs" | "sm" | "md" | "lg" | "icon";

const BASE =
  "inline-flex items-center justify-center gap-gutter-sm rounded-full font-semibold transition-[background-color,border-color,color,scale] duration-120 ease-out active:scale-98 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-40 data-[pending=true]:opacity-70";

const variants: Record<Variant, string> = {
  primary: "bg-primary-container text-on-primary-container hover:bg-primary-container/80",
  secondary: "border border-primary/25 bg-secondary-container text-on-secondary-container hover:border-primary/50 hover:bg-primary-container/40",
  outline: "border border-primary/50 bg-transparent text-primary hover:border-primary hover:bg-primary/5",
  tonal: "bg-secondary-container text-on-secondary-container hover:bg-primary-container/40",
  inverse: "bg-primary text-on-primary hover:bg-primary/85",
};

const sizes: Record<Size, string> = {
  xs: "min-h-touch px-gutter-lg text-label-eyebrow",
  sm: "min-h-touch px-gutter-md text-body-sm",
  md: "min-h-touch px-gutter-xl text-body-md",
  lg: "min-h-touch-lg px-section text-title-md",
  icon: "size-touch",
};

function Spinner() {
  return (
    <svg data-slot="spinner" aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-4 shrink-0 animate-spin">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Button({
  variant = "primary",
  size = "md",
  pending = false,
  pendingText,
  className = "",
  type = "button",
  disabled,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size; pending?: boolean; pendingText?: ReactNode }) {
  return (
    <button
      type={type}
      data-slot="button"
      data-variant={variant}
      data-size={size}
      data-pending={pending || undefined}
      aria-busy={pending || undefined}
      disabled={disabled || pending}
      className={`${BASE} ${sizes[size]} ${variants[variant]} ${className}`}
      {...props}
    >
      {pending && <Spinner />}
      {pending && pendingText ? pendingText : children}
    </button>
  );
}
