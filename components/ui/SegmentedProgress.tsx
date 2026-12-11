/** 용도: 구간 비율 막대 (걷기/지하철 비중). 카탈로그 progress-segmented-walk / route-card-segmented. */
export function SegmentedProgress({ segments }: { segments: { label: string; weight: number }[] }) {
  const total = segments.reduce((s, x) => s + x.weight, 0) || 1;
  const pct = segments.map((s) => Math.round((s.weight / total) * 100));
  const alt = segments.map((s, i) => `${s.label} ${pct[i]}%`).join(", ");
  const shades = ["bg-primary", "bg-primary-container", "bg-secondary-container", "bg-outline"];
  return (
    <div role="img" aria-label={alt} className="flex h-2 w-full gap-gutter-xs overflow-hidden rounded-full">
      {segments.map((s, i) => (
        <span key={s.label} className={shades[i % shades.length]} style={{ flexGrow: s.weight }} />
      ))}
    </div>
  );
}
