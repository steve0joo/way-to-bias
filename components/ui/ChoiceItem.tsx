import type { ComponentProps } from "react";

export function ChoiceItemGroup({ className = "", ...props }: ComponentProps<"div">) {
  return <div data-slot="item-group" className={`group/item-group flex flex-col gap-gutter-sm ${className}`} {...props} />;
}

export function ChoiceItem({ selected = false, className = "", ...props }: ComponentProps<"div"> & { selected?: boolean }) {
  return (
    <div
      data-slot="item"
      data-state={selected ? "selected" : "idle"}
      className={`group/item flex flex-col rounded-lg border-2 transition-colors ease-surface-enter ${selected ? "border-primary bg-surface-low" : "border-outline-variant bg-surface"} ${className}`}
      {...props}
    />
  );
}

export function ChoiceItemMedia({ className = "", ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="item-media"
      className={`flex size-section shrink-0 items-center justify-center self-start rounded-full border-2 text-label-md font-semibold group-data-[state=selected]/item:border-primary group-data-[state=selected]/item:bg-primary group-data-[state=selected]/item:text-on-primary group-data-[state=idle]/item:border-primary group-data-[state=idle]/item:bg-surface group-data-[state=idle]/item:text-primary ${className}`}
      {...props}
    />
  );
}

export function ChoiceItemContent({ className = "", ...props }: ComponentProps<"div">) {
  return <div data-slot="item-content" className={`flex min-w-0 flex-1 flex-col gap-gutter-xs ${className}`} {...props} />;
}

export function ChoiceItemTitle({ className = "", ...props }: ComponentProps<"div">) {
  return <div data-slot="item-title" className={`flex flex-wrap items-center gap-gutter-sm text-body-md font-semibold text-on-surface ${className}`} {...props} />;
}

export function ChoiceItemDescription({ className = "", ...props }: ComponentProps<"p">) {
  return <p data-slot="item-description" className={`text-body-sm text-on-surface-variant ${className}`} {...props} />;
}

export function ChoiceItemActions({ className = "", ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="item-actions"
      className={`flex items-center gap-gutter-sm border-t border-outline-variant px-gutter-md py-gutter-xs ${className}`}
      {...props}
    />
  );
}
