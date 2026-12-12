/** 용도: 카드형 라디오 선택 (회차 선택 등). 카탈로그 radio-standard. (PRD 범위 밖, 사용자 요청으로 추가) */
export function RadioCard({
  name,
  value,
  options,
  onChange,
}: {
  name: string;
  value: string;
  options: { value: string; label: string; description?: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <div role="radiogroup" className="flex flex-col gap-gutter-sm">
      {options.map((o) => (
        <label key={o.value} className={`flex min-h-touch cursor-pointer items-center gap-gutter-md rounded-lg border p-gutter-lg transition duration-120 ease-out active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100 ${o.value === value ? "border-primary bg-surface-container" : "border-outline-variant bg-surface-low"}`}>
          <input type="radio" name={name} value={o.value} checked={o.value === value} onChange={() => onChange(o.value)} className="accent-primary-container" />
          <span>
            <span className="block text-body-md font-medium text-on-surface">{o.label}</span>
            {o.description && <span className="block text-body-sm text-on-surface-variant">{o.description}</span>}
          </span>
        </label>
      ))}
    </div>
  );
}
