import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "ghost";

const variants: Record<Variant, string> = {
  primary: "bg-primary-container text-on-primary-container",
  secondary: "bg-secondary-container text-on-secondary-container",
  ghost: "bg-transparent text-primary border border-outline-variant",
};

export function Button({
  variant = "primary",
  className = "",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type={type}
      className={`min-h-touch rounded-control px-gutter-lg text-body-md font-semibold transition-opacity duration-120 ease-out active:opacity-80 disabled:opacity-40 ${variants[variant]} ${className}`}
      {...props}
    />
  );
}
