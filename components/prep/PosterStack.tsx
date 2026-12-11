export function PosterStack({ chips }: { chips: string[] }) {
  return (
    <div aria-hidden className="relative mx-auto h-80 w-full max-w-sm">
      <div className="absolute left-4 top-10 h-64 w-44 -rotate-6 rounded-lg bg-light-surface-dim shadow-xl" />
      <div className="absolute left-8 top-6 h-64 w-44 -rotate-3 rounded-lg bg-light-card-bottom shadow-xl" />
      <div className="absolute left-12 top-2 h-64 w-44 overflow-hidden rounded-lg bg-linear-to-b from-light-card-top to-light-card-bottom shadow-2xl ring-1 ring-light-outline">
        <div className="h-5 bg-light-poster-ink" />
        <div className="relative h-16 overflow-hidden">
          <span className="absolute left-1/2 top-4 size-32 -translate-x-1/2 rounded-full bg-light-poster-sun" />
        </div>
        <div className="h-full bg-linear-to-b from-light-surface to-light-card-bottom" />
      </div>
      <ul className="absolute right-0 top-20 flex flex-col items-start gap-gutter-sm">
        {chips.map((chip) => (
          <li
            key={chip}
            className="rounded-full bg-light-surface px-gutter-lg py-gutter-sm text-body-md font-semibold text-light-on-surface shadow-lg"
          >
            {chip}
          </li>
        ))}
      </ul>
    </div>
  );
}
