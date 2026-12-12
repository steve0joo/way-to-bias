"use client";

import { createContext, useContext, useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";

type TooltipState = { open: boolean; setOpen(open: boolean): void; contentId: string };

const TooltipContext = createContext<TooltipState | null>(null);

function useTooltip(): TooltipState {
  const state = useContext(TooltipContext);
  if (!state) throw new Error("Tooltip parts must be inside <Tooltip>");
  return state;
}

export function Tooltip({ children, className = "" }: { children: ReactNode; className?: string }) {
  const [open, setOpen] = useState(false);
  const contentId = useId();
  const root = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    function onPointer(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    <TooltipContext.Provider value={{ open, setOpen, contentId }}>
      <span ref={root} data-slot="tooltip" data-state={open ? "open" : "closed"} className={`relative inline-flex ${className}`}>
        {children}
      </span>
    </TooltipContext.Provider>
  );
}

export function TooltipTrigger({ className = "", onClick, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  const { open, setOpen, contentId } = useTooltip();
  const pressed = useRef(false);
  return (
    <button
      type="button"
      data-slot="tooltip-trigger"
      aria-describedby={contentId}
      aria-expanded={open}
      onClick={(event) => {
        setOpen(!open);
        onClick?.(event);
      }}
      onPointerEnter={(event) => event.pointerType !== "touch" && setOpen(true)}
      onPointerLeave={(event) => event.pointerType !== "touch" && setOpen(false)}
      onPointerDown={() => {
        pressed.current = true;
      }}
      onFocus={() => !pressed.current && setOpen(true)}
      onBlur={() => {
        pressed.current = false;
        setOpen(false);
      }}
      className={`inline-flex min-h-touch items-center gap-gutter-xs rounded-full px-gutter-sm transition-colors duration-120 ease-out hover:bg-surface-low focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${className}`}
      {...props}
    />
  );
}

export function TooltipContent({ children, className = "" }: { children: ReactNode; className?: string }) {
  const { open, contentId } = useTooltip();
  return (
    <span
      id={contentId}
      role="tooltip"
      data-slot="tooltip-content"
      hidden={!open}
      className={`absolute end-0 top-full z-20 mt-gutter-xs w-max max-w-64 rounded-md bg-primary px-gutter-md py-gutter-sm text-body-sm text-on-primary ${className}`}
    >
      {children}
    </span>
  );
}

export function StatusDot({ tone }: { tone: "live" | "off" }) {
  return (
    <span
      data-slot="status-dot"
      aria-hidden="true"
      className={`size-2 shrink-0 rounded-full ${tone === "live" ? "bg-mark-yes motion-safe:animate-pulse" : "bg-outline"}`}
    />
  );
}
