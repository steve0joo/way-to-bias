import { useId, useState, type DragEvent } from "react";
import { CameraIcon, PhotoIcon } from "@/components/ui/icons";
import { posterFocusClass, type PosterFocusClass } from "./posterImage";

type PosterStackProps = {
  previewSrc?: string;
  status?: string;
  onFile(file: File): void;
  onLink(text: string): void;
};

function droppedLink(e: DragEvent): string {
  return (
    (
      e.dataTransfer.getData("text/uri-list") ||
      e.dataTransfer.getData("text/plain")
    )
      .split("\n")[0]
      ?.trim() ?? ""
  );
}

export function PosterStack({
  previewSrc,
  status,
  onFile,
  onLink,
}: PosterStackProps) {
  const inputId = useId();
  const [dragging, setDragging] = useState(false);
  const [focus, setFocus] = useState<PosterFocusClass>("object-center");
  const busy = Boolean(status);

  const dragHandlers = busy
    ? {
        onDragOver: (e: DragEvent) => e.preventDefault(),
        onDrop: (e: DragEvent) => e.preventDefault(),
      }
    : {
        onDragEnter: (e: DragEvent) => {
          e.preventDefault();
          setDragging(true);
        },
        onDragOver: (e: DragEvent) => {
          e.preventDefault();
          setDragging(true);
        },
        onDragLeave: (e: DragEvent) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null))
            setDragging(false);
        },
        onDrop: (e: DragEvent) => {
          e.preventDefault();
          setDragging(false);
          const file = e.dataTransfer.files?.[0];
          if (file) return onFile(file);
          const link = droppedLink(e);
          if (link) onLink(link);
        },
      };

  return (
    <div
      data-testid="poster-drop-area"
      data-dragging={dragging}
      className="relative mx-auto h-80 w-full max-w-sm"
      {...dragHandlers}
    >
      <div data-testid="poster-cards" className="relative mx-auto h-full w-52">
        <div
          aria-hidden
          className="absolute left-0 top-10 h-64 w-44 -rotate-6 rounded-lg border border-outline-variant bg-surface-high"
        />
        <div
          aria-hidden
          className="absolute left-4 top-6 h-64 w-44 -rotate-3 rounded-lg border border-outline-variant bg-surface-low"
        />
        <label
          htmlFor={busy ? undefined : inputId}
          className={`absolute left-8 top-2 block h-64 w-44 overflow-hidden rounded-lg bg-surface border border-transparent ring-1 transition-[box-shadow,scale] duration-120 ease-out ${
            dragging
              ? "scale-105 ring-4 ring-primary"
              : previewSrc || busy
                ? "ring-outline-variant"
                : "ring-2 ring-primary/60"
          } ${busy ? "" : "cursor-pointer focus-within:ring-4 focus-within:ring-primary"}`}
        >
          {previewSrc ? (
            // eslint-disable-next-line @next/next/no-img-element -- the preview is a local blob URL, which next/image can't optimize
            <img
              src={previewSrc}
              alt="Your poster"
              onLoad={(e) => setFocus(posterFocusClass(e.currentTarget.naturalWidth, e.currentTarget.naturalHeight))}
              className={`size-full object-cover ${focus} outline outline-1 -outline-offset-1 outline-outline-variant`}
            />
          ) : (
            <span className="flex size-full flex-col items-center justify-center gap-gutter-sm px-gutter-md text-center">
              <PhotoIcon className="size-10 text-primary" />
              <span className="flex min-h-touch items-center gap-gutter-sm whitespace-nowrap rounded-full bg-primary-container px-gutter-lg text-body-sm font-semibold text-on-primary-container">
                <CameraIcon className="size-4 shrink-0" />
                Add your poster
              </span>
              <span className="hidden text-body-sm text-on-surface-variant pointer-fine:block">
                or drop it here
              </span>
            </span>
          )}
          {busy && (
            <span
              aria-hidden
              className="absolute inset-0 animate-pulse bg-surface/40"
            />
          )}
          {dragging && (
            <span className="absolute inset-0 flex flex-col items-center justify-center gap-gutter-sm bg-primary-container/85 px-gutter-md text-center text-body-md font-semibold text-on-primary-container">
              <PhotoIcon className="size-8" />
              Drop to read your poster
            </span>
          )}
          {!busy && (
            <input
              id={inputId}
              type="file"
              accept="image/jpeg,image/png"
              aria-label="Drop a poster here or pick a photo"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) onFile(f);
              }}
            />
          )}
        </label>
      </div>
      {status && (
        <p
          role="status"
          className="absolute inset-x-0 -bottom-gutter-sm text-center text-body-md font-semibold text-on-surface"
        >
          {status}
        </p>
      )}
    </div>
  );
}
