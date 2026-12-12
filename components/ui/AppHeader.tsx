import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

export function AppHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <header className="flex items-center justify-between gap-gutter-md bg-surface px-page-margin py-gutter-sm">
      <div className="min-w-0">
        <Link
          href="/"
          draggable={false}
          className="group -ms-gutter-xs [-webkit-touch-callout:none] inline-flex min-h-touch items-center gap-gutter-sm rounded-full py-gutter-xs ps-gutter-xs pe-gutter-md transition-[background-color,scale] duration-120 ease-out hover:bg-on-surface-variant/10 active:scale-98 active:bg-on-surface-variant/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <Image
            src="/logo.webp"
            alt=""
            width={40}
            height={40}
            priority
            draggable={false}
            className="size-10 rounded-md transition-transform duration-120 ease-out group-hover:-rotate-6 group-hover:scale-105 group-active:rotate-0 group-active:scale-95"
          />
          <span className="font-display text-title-md font-semibold text-on-surface">{title}</span>
        </Link>
        {subtitle && <p className="text-label-md text-on-surface-variant">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}
