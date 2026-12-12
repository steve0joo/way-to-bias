/** 용도: 이동 화면 단계 배너 ("Step 5 of 10" + 노선 색). 카탈로그 gps-step-banner. 노선 색은 데이터 값을 인라인으로 쓴다. */
export function StepBanner({
  current,
  total,
  title,
  lineColor,
}: {
  current: number;
  total: number;
  title: string;
  lineColor?: string;
}) {
  return (
    <div className="flex items-center gap-gutter-md rounded-lg bg-surface-container p-gutter-lg">
      <span aria-hidden className="h-10 w-1.5 rounded-full bg-outline" style={lineColor ? { backgroundColor: lineColor } : undefined} />
      <div>
        <p className="text-label-eyebrow font-semibold uppercase tracking-wider text-on-surface-variant">Step {current} of {total}</p>
        <p className="font-display text-title-lg font-semibold text-on-surface">{title}</p>
      </div>
    </div>
  );
}
