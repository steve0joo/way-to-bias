export function TypingIndicator() {
  return (
    <span role="status" aria-label="Typing" className="flex items-center gap-gutter-xs py-gutter-xs">
      {[0, 1, 2].map((dot) => (
        <span key={dot} aria-hidden="true" className="size-gutter-sm rounded-full bg-on-surface-variant" />
      ))}
    </span>
  );
}
