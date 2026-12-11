import { useId } from "react";

/** 용도: 목록에서 하나 고르기 (언어 선택 등). 카탈로그 select-native. */
export function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-gutter-xs">
      <label htmlFor={id} className="text-label-md font-semibold text-on-surface-variant">{label}</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className="min-h-touch rounded-control border border-outline-variant bg-surface-lowest px-gutter-lg text-body-md text-on-surface">
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  );
}
