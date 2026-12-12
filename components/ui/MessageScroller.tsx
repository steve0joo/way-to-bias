"use client";

import type { ComponentProps } from "react";
import {
  MessageScroller as Primitive,
  useMessageScroller,
  useMessageScrollerScrollable,
  useMessageScrollerVisibility,
} from "@shadcn/react/message-scroller";

export function MessageScrollerProvider(props: ComponentProps<typeof Primitive.Provider>) {
  return <Primitive.Provider {...props} />;
}

export function MessageScroller({ className = "", ...props }: ComponentProps<typeof Primitive.Root>) {
  return (
    <Primitive.Root data-slot="message-scroller" className={`group/message-scroller relative flex size-full min-h-0 flex-col overflow-hidden ${className}`} {...props} />
  );
}

export function MessageScrollerViewport({ className = "", ...props }: ComponentProps<typeof Primitive.Viewport>) {
  return (
    <Primitive.Viewport
      data-slot="message-scroller-viewport"
      className={`size-full min-h-0 min-w-0 overflow-y-auto overscroll-contain data-pending-scroll:invisible ${className}`}
      {...props}
    />
  );
}

export function MessageScrollerContent({ className = "", ...props }: ComponentProps<typeof Primitive.Content>) {
  return <Primitive.Content data-slot="message-scroller-content" className={`flex h-max min-h-full flex-col gap-gutter-md ${className}`} {...props} />;
}

export function MessageScrollerItem({ className = "", scrollAnchor = false, ...props }: ComponentProps<typeof Primitive.Item>) {
  return <Primitive.Item data-slot="message-scroller-item" scrollAnchor={scrollAnchor} className={`min-w-0 shrink-0 ${className}`} {...props} />;
}

export function MessageScrollerButton({ direction = "end", className = "", children, ...props }: ComponentProps<typeof Primitive.Button>) {
  return (
    <Primitive.Button
      data-slot="message-scroller-button"
      data-direction={direction}
      direction={direction}
      className={`absolute left-1/2 flex size-touch -translate-x-1/2 items-center justify-center rounded-full border border-outline-variant bg-surface text-on-surface transition-opacity ease-surface-enter data-[active=false]:pointer-events-none data-[active=false]:opacity-0 data-[active=true]:opacity-100 data-[direction=end]:bottom-gutter-md data-[direction=start]:top-gutter-md ${className}`}
      {...props}
    >
      {children ?? (
        <>
          <svg aria-hidden="true" viewBox="0 0 24 24" className={`size-gutter-xl ${direction === "start" ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 5v14M5 12l7 7 7-7" />
          </svg>
          <span className="sr-only">{direction === "end" ? "Scroll to end" : "Scroll to start"}</span>
        </>
      )}
    </Primitive.Button>
  );
}

export { useMessageScroller, useMessageScrollerScrollable, useMessageScrollerVisibility };
