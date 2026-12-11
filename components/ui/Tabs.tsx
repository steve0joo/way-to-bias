/** 용도: 모드 전환 세그먼트 (사진/URL 등). 카탈로그 tabs-horizontal. */
export function Tabs({
  items,
  value,
  onChange,
}: {
  items: { id: string; label: string }[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <div role="tablist" className="flex gap-gutter-xs rounded-full bg-surface-low p-gutter-xs">
      {items.map((t) => (
        <button
          key={t.id}
          role="tab"
          type="button"
          aria-selected={t.id === value}
          onClick={() => onChange(t.id)}
          className={`min-h-touch flex-1 rounded-full px-gutter-md text-label-md font-semibold ${t.id === value ? "bg-primary text-on-primary" : "text-on-surface-variant"}`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
