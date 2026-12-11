import { RouteIcon, SparkleIcon } from "@/components/ui/icons";

export function StartHeader({ onDemo }: { onDemo(): void }) {
  return (
    <header className="flex items-center justify-between gap-gutter-sm px-page-margin py-gutter-lg">
      <div className="flex items-center gap-gutter-sm">
        <span className="flex size-10 items-center justify-center rounded-md bg-light-on-surface text-light-surface">
          <SparkleIcon className="size-5" />
        </span>
        <p className="font-display text-title-md font-bold text-light-on-surface">Road to Bias</p>
      </div>
      <div className="flex items-center gap-gutter-xs">
        <button
          type="button"
          onClick={onDemo}
          className="flex min-h-touch items-center gap-gutter-xs rounded-full bg-primary-container px-gutter-md text-body-sm font-semibold text-on-primary-container shadow-lg shadow-primary-container/30 active:opacity-80"
        >
          <RouteIcon className="size-4" />
          Demo
        </button>
        <select
          aria-label="Language"
          defaultValue="en"
          className="min-h-touch rounded-full border border-light-outline bg-light-surface px-gutter-md text-body-sm font-semibold text-light-on-surface"
        >
          <option value="en">English</option>
        </select>
      </div>
    </header>
  );
}
