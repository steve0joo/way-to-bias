export function Separator({ label, decorative = true, className = "" }: { label?: string; decorative?: boolean; className?: string }) {
  const a11y = decorative ? { "aria-hidden": true } : { role: "separator", "aria-orientation": "horizontal" as const };
  if (!label) return <div data-slot="separator" className={`h-px w-full shrink-0 bg-outline-variant ${className}`} {...a11y} />;
  return (
    <div data-slot="separator" className={`flex items-center gap-gutter-md text-label-md font-semibold text-on-surface-variant ${className}`} {...a11y}>
      <span className="h-px flex-1 bg-outline-variant" />
      {label}
      <span className="h-px flex-1 bg-outline-variant" />
    </div>
  );
}
