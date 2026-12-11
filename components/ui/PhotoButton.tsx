import { useId } from "react";
import { buttonBase, buttonVariants, type ButtonVariant } from "./Button";
import { CameraIcon, PhotoIcon } from "./icons";

type Source = "camera" | "library";

export function PhotoButton({
  source,
  label,
  onFile,
  variant = source === "camera" ? "primary" : "secondary",
  className = "",
}: {
  source: Source;
  label: string;
  onFile: (file: File) => void;
  variant?: ButtonVariant;
  className?: string;
}) {
  const id = useId();
  const SourceIcon = source === "camera" ? CameraIcon : PhotoIcon;
  return (
    <label
      htmlFor={id}
      data-variant={variant}
      className={`${buttonBase} ${buttonVariants[variant]} flex cursor-pointer items-center justify-center gap-gutter-sm focus-within:outline-2 focus-within:outline-primary-container ${className}`}
    >
      <SourceIcon className="size-5 shrink-0" />
      <span>{label}</span>
      <input
        id={id}
        aria-label={label}
        type="file"
        accept="image/jpeg,image/png"
        {...(source === "camera" ? { capture: "environment" as const } : {})}
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) onFile(f);
        }}
      />
    </label>
  );
}
