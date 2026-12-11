/** 용도: 기다리는 동안 자리 표시. 카탈로그 skeleton-text / skeleton-card. */
export function Skeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div role="status" aria-busy="true" aria-label="Loading" className="flex animate-pulse flex-col gap-gutter-sm">
      {Array.from({ length: lines }, (_, i) => (
        <div key={i} className={`h-4 rounded-sm bg-surface-high ${i === lines - 1 ? "w-2/3" : "w-full"}`} />
      ))}
    </div>
  );
}
