export function SkeletonShape({ className = "" }: { className?: string }) {
  return <div data-slot="skeleton" aria-hidden="true" className={`animate-pulse bg-surface-low ${className}`} />;
}

export function Skeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div role="status" aria-busy="true" aria-label="Loading" className="flex flex-col gap-gutter-sm">
      {Array.from({ length: lines }, (_, i) => (
        <SkeletonShape key={i} className={`h-4 rounded-sm ${i === lines - 1 ? "w-2/3" : "w-full"}`} />
      ))}
    </div>
  );
}
