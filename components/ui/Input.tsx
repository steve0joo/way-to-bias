import { useId, type InputHTMLAttributes, type ReactNode } from "react";

/** 용도: 텍스트 입력 (장소·계정 검색 등). 카탈로그 input-field-text. */
export function Input({
  label,
  hideLabel = false,
  error,
  action,
  value,
  onChange,
  className = "",
  ...props
}: { label: string; hideLabel?: boolean; error?: string; action?: ReactNode; value: string; onChange: (v: string) => void } & Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "value">) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className={`flex flex-col gap-gutter-xs ${className}`}>
      <label htmlFor={id} className={hideLabel ? "sr-only" : "text-label-md font-semibold text-on-surface-variant"}>{label}</label>
      <div className="flex items-center gap-gutter-xs">
        <input
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="min-h-touch w-full min-w-0 flex-1 rounded-full border border-outline-variant bg-surface-low px-gutter-xl text-body-md text-on-surface placeholder:text-outline aria-invalid:border-error"
          {...props}
        />
        {action}
      </div>
      {error && <p id={errorId} className="px-gutter-md text-body-sm text-error">{error}</p>}
    </div>
  );
}
