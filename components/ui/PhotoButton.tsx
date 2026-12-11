import { useId } from "react";
import { CameraIcon, PhotoIcon } from "./icons";

type Source = "camera" | "library";

const looks: Record<Source, { variant: string; className: string }> = {
  camera: { variant: "primary", className: "bg-primary-container text-on-primary-container" },
  library: { variant: "secondary", className: "bg-secondary-container text-on-secondary-container" },
};

export function PhotoButton({ source, label, onFile }: { source: Source; label: string; onFile: (file: File) => void }) {
  const id = useId();
  const look = looks[source];
  const SourceIcon = source === "camera" ? CameraIcon : PhotoIcon;
  return (
    <label
      htmlFor={id}
      data-variant={look.variant}
      className={`flex min-h-touch cursor-pointer items-center justify-center gap-gutter-sm rounded-md px-gutter-lg text-body-md font-semibold transition-opacity duration-120 ease-out focus-within:outline-2 focus-within:outline-primary active:opacity-80 ${look.className}`}
    >
      <SourceIcon />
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
