import { useId, type InputHTMLAttributes } from "react";

/** 용도: 텍스트 입력 (장소·계정 검색 등). 카탈로그 input-field-text. */
export function Input({
  label,
  value,
  onChange,
  ...props
}: { label: string; value: string; onChange: (v: string) => void } & Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "value">) {
  const id = useId();
  return (
    <div className="flex flex-col gap-gutter-xs">
      <label htmlFor={id} className="text-label-md font-semibold text-on-surface-variant">{label}</label>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-touch rounded-control border border-outline-variant bg-surface-lowest px-gutter-lg text-body-md text-on-surface placeholder:text-outline"
        {...props}
      />
    </div>
  );
}
