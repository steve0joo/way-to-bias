import type { ButtonHTMLAttributes } from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "soft";

export const buttonVariants: Record<ButtonVariant, string> = {
  primary: "bg-primary-container text-on-primary-container",
  secondary: "bg-secondary-container text-on-secondary-container",
  ghost: "bg-transparent text-primary border border-outline-variant",
  soft: "bg-light-surface-dim text-light-on-surface",
};

export const buttonBase =
  "min-h-touch rounded-md px-gutter-lg text-body-md font-semibold transition-opacity duration-120 ease-out active:opacity-80 disabled:opacity-40";

export function Button({
  variant = "primary",
  className = "",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return <button type={type} data-variant={variant} className={`${buttonBase} ${buttonVariants[variant]} ${className}`} {...props} />;
}
