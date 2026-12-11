/** 용도: 켜고 끄는 스위치 (Simulated walk). 카탈로그 toggle-standard / toggle-label. */
export function Toggle({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="flex min-h-touch w-full items-center justify-between gap-gutter-md rounded-lg bg-surface-low px-gutter-lg py-gutter-sm text-left"
    >
      <span>
        <span className="block text-body-md font-semibold text-on-surface">{label}</span>
        {description && <span className="block text-body-sm text-on-surface-variant">{description}</span>}
      </span>
      <span className={`flex h-6 w-11 shrink-0 items-center rounded-full px-gutter-xs transition-colors duration-120 ${checked ? "bg-primary-container" : "bg-surface-highest"}`}>
        <span className={`h-4 w-4 rounded-full bg-on-primary-container transition-transform duration-120 ${checked ? "translate-x-5" : ""}`} />
      </span>
    </button>
  );
}
