import type { ComponentProps } from "react";

export function MessageGroup({ className = "", ...props }: ComponentProps<"div">) {
  return <div data-slot="message-group" className={`flex min-w-0 flex-col gap-gutter-xs ${className}`} {...props} />;
}

export function Message({ className = "", align = "start", ...props }: ComponentProps<"div"> & { align?: "start" | "end" }) {
  return (
    <div
      data-slot="message"
      data-align={align}
      className={`group/message relative flex w-full min-w-0 gap-gutter-sm text-body-md data-[align=end]:flex-row-reverse ${className}`}
      {...props}
    />
  );
}

export function MessageAvatar({ className = "", ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="message-avatar"
      aria-hidden="true"
      className={`flex size-section shrink-0 items-center justify-center self-end overflow-hidden rounded-full bg-primary text-on-primary ${className}`}
      {...props}
    />
  );
}

export function MessageContent({ className = "", ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="message-content"
      className={`flex w-full min-w-0 flex-col gap-gutter-xs break-words group-data-[align=end]/message:items-end ${className}`}
      {...props}
    />
  );
}

export function MessageHeader({ className = "", ...props }: ComponentProps<"div">) {
  return <div data-slot="message-header" className={`flex min-w-0 items-center px-gutter-md text-label-md font-medium text-on-surface-variant ${className}`} {...props} />;
}

export function MessageFooter({ className = "", ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="message-footer"
      className={`flex min-w-0 items-center px-gutter-md text-label-md font-medium text-on-surface-variant group-data-[align=end]/message:justify-end ${className}`}
      {...props}
    />
  );
}
