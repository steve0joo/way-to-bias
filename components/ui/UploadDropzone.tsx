import { useId } from "react";

/** 용도: 사진 찍기·고르기 입력 (포스터, 표지판). 카탈로그 upload-dropzone / camera-viewfinder. */
export function UploadDropzone({ label, onFile }: { label: string; onFile: (file: File) => void }) {
  const id = useId();
  return (
    <label htmlFor={id} className="flex min-h-32 cursor-pointer flex-col items-center justify-center gap-gutter-sm rounded-lg border-2 border-dashed border-outline-variant bg-surface-low p-section text-center">
      <span className="text-body-md font-semibold text-on-surface">{label}</span>
      <span className="text-body-sm text-on-surface-variant">JPG or PNG</span>
      <input
        id={id}
        aria-label={label}
        type="file"
        accept="image/jpeg,image/png"
        capture="environment"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
        }}
      />
    </label>
  );
}
