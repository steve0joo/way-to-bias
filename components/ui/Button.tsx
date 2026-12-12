import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "ghost" | "inverse";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary: "bg-primary-container text-on-primary-container",
  secondary: "bg-secondary-container text-on-secondary-container border border-outline-variant",
  ghost: "bg-transparent text-primary",
  inverse: "bg-primary text-on-primary",
};

const sizes: Record<Size, string> = {
  sm: "min-h-touch px-gutter-md text-body-sm",
  md: "min-h-touch px-gutter-xl text-body-md",
  lg: "min-h-touch-lg px-section text-title-md",
};

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return (
    <button
      type={type}
      data-variant={variant}
      data-size={size}
      className={`rounded-full font-semibold transition duration-120 ease-out enabled:active:scale-95 enabled:active:opacity-80 disabled:opacity-40 motion-reduce:transition-none motion-reduce:enabled:active:scale-100 ${sizes[size]} ${variants[variant]} ${className}`}
      {...props}
    />
  );
}
