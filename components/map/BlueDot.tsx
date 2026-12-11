export function BlueDot({ headingDeg }: { headingDeg: number | null }) {
  return (
    <div role="img" aria-label="Your location" className="relative flex size-12 items-center justify-center">
      {headingDeg !== null && (
        <svg
          data-testid="heading-cone"
          aria-hidden
          viewBox="0 0 48 48"
          className="absolute inset-0 size-12 fill-primary opacity-40"
          style={{ transform: `rotate(${headingDeg}deg)` }}
        >
          <path d="M24 24 L12 3.2 A24 24 0 0 1 36 3.2 Z" />
        </svg>
      )}
      <span className="relative size-4 rounded-full border-2 border-on-primary-container bg-primary-container" />
    </div>
  );
}
