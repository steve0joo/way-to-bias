import type { ReactNode } from "react";
import * as RadixToast from "@radix-ui/react-toast";

export const TOAST_DURATION_MS = 6000;

export function Toast({
  label,
  duration = TOAST_DURATION_MS,
  className = "",
  children,
}: {
  label: string;
  duration?: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <RadixToast.Provider duration={duration} swipeDirection="left">
      <RadixToast.Root
        defaultOpen
        type="background"
        className="data-[state=open]:animate-toast-slide-in data-[state=closed]:animate-toast-slide-out data-[swipe=move]:translate-x-(--radix-toast-swipe-move-x) data-[swipe=cancel]:translate-x-0 data-[swipe=end]:animate-toast-slide-out"
      >
        {children}
      </RadixToast.Root>
      <RadixToast.Viewport label={label} hotkey={[]} className={`pointer-events-none list-none outline-none *:pointer-events-auto ${className}`} />
    </RadixToast.Provider>
  );
}
