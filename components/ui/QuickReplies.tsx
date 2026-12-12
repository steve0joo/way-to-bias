export type QuickReply = { label: string; onSelect(): void };

export function QuickReplies({ options, label = "Quick replies" }: { options: QuickReply[]; label?: string }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-gutter-xs">
      {options.map((option) => (
        <button
          key={option.label}
          type="button"
          onClick={option.onSelect}
          className="min-h-touch rounded-full border border-outline-variant bg-surface px-gutter-md text-body-sm font-medium text-on-surface active:opacity-80"
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
