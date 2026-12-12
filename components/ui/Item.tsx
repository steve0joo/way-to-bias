import type { HTMLAttributes, LiHTMLAttributes } from "react";

export function ItemGroup({ className = "", ...props }: HTMLAttributes<HTMLUListElement>) {
  return (
    <ul
      data-slot="item-group"
      className={`flex flex-col divide-y divide-outline-variant overflow-hidden rounded-lg border border-outline-variant bg-surface ${className}`}
      {...props}
    />
  );
}

const INTERACTIVE_ROW =
  "group/item relative cursor-pointer transition-colors duration-120 ease-out hover:bg-surface-low active:bg-primary-container/40 has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-primary";

export const itemTargetClass = "text-left after:absolute after:inset-0 after:content-[''] focus-visible:outline-none";
export const itemOverTargetClass = "relative z-10";
export const itemChevronClass = "transition-transform duration-120 ease-out group-hover/item:translate-x-gutter-xs";

export function Item({ interactive = false, className = "", ...props }: LiHTMLAttributes<HTMLLIElement> & { interactive?: boolean }) {
  return (
    <li
      data-slot="item"
      data-interactive={interactive || undefined}
      className={`flex items-start gap-gutter-md p-gutter-lg ${interactive ? INTERACTIVE_ROW : ""} ${className}`}
      {...props}
    />
  );
}

export function ItemMedia({ className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div data-slot="item-media" className={`shrink-0 ${className}`} {...props} />;
}

export function ItemContent({ className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div data-slot="item-content" className={`flex min-w-0 flex-1 flex-col gap-gutter-xs ${className}`} {...props} />;
}

export function ItemTitle({ className = "", ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p data-slot="item-title" className={`text-body-md font-semibold leading-snug text-on-surface [overflow-wrap:break-word] ${className}`} {...props} />;
}

export function ItemDescription({ className = "", ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p data-slot="item-description" className={`text-body-sm text-on-surface-variant [overflow-wrap:anywhere] ${className}`} {...props} />;
}

export function ItemActions({ className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div data-slot="item-actions" className={`flex shrink-0 items-center gap-gutter-sm ${className}`} {...props} />;
}
