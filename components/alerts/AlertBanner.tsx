"use client";

import { useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ScreenBand } from "@/components/ui/ScreenBand";
import { StatusDot, Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/Tooltip";
import type { Alert, AlertCategory, StockItem, StockStatus, Subscription, XPost } from "@/types/contracts";
import { useAlertPolling } from "./useAlertPolling";

export type AlertBannerProps = {
  subscription?: Subscription;
  pollSeconds?: number;
};

export const CATEGORY_LABEL: Record<AlertCategory, string> = {
  goods: "MD",
  schedule: "Schedule",
  entry: "Entry",
  ticket: "Ticket",
  cancellation: "Cancelled",
};

export const STOCK_LABEL: Record<StockStatus, string> = {
  sold_out: "Sold out",
  low: "Few left",
  restocked: "Restocked",
  available: "On sale",
};

export function hhmm(iso: string): string {
  return /T(\d{2}:\d{2})/.exec(iso)?.[1] ?? iso;
}

export const AUTO_DISMISS_MS = 8_000;
export const EXIT_MS = 200;
const SWIPE_CLOSE_PX = 40;
const STAYS_UNTIL_CLOSED: ReadonlySet<AlertCategory> = new Set(["cancellation", "entry", "schedule"]);

export function AlertBanner({ subscription, pollSeconds = 60 }: AlertBannerProps) {
  const polling = useAlertPolling(subscription, { intervalMs: pollSeconds * 1000 });

  if (!subscription || polling.status === "off") return null;

  if (polling.status === "paused") {
    return (
      <div className="flex items-center gap-gutter-xs">
        <Tooltip>
          <TooltipTrigger className="text-label-md font-medium text-on-surface-variant">
            <StatusDot tone="off" />
            Alerts paused
          </TooltipTrigger>
          <TooltipContent>{`Couldn't check @${subscription.handle}. Tap Retry to try again.`}</TooltipContent>
        </Tooltip>
        <Button variant="outline" size="sm" onClick={polling.retry}>Retry</Button>
      </div>
    );
  }

  const latest = polling.fresh[0];
  const checked = polling.checkedAt ? ` Last checked ${hhmm(polling.checkedAt)}.` : "";
  return (
    <>
      <Tooltip>
        <TooltipTrigger className="text-label-md font-medium text-on-surface">
          <StatusDot tone="live" />
          Alerts on
        </TooltipTrigger>
        <TooltipContent>{`Watching @${subscription.handle} for new posts.${checked}`}</TooltipContent>
      </Tooltip>
      {latest && <AlertToast key={latest.id} alert={latest} acknowledge={polling.acknowledge} />}
    </>
  );
}

function AlertToast({ alert, acknowledge }: { alert: Alert; acknowledge: (id: string) => void }) {
  const [expanded, setExpanded] = useState(false);
  const [closing, setClosing] = useState(false);
  const [held, setHeld] = useState(false);
  const [dragY, setDragY] = useState(0);
  const dragStartY = useRef<number | null>(null);
  const swiped = useRef(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const wasExpanded = useRef(false);
  const autoCloses = !STAYS_UNTIL_CLOSED.has(alert.category);

  useEffect(() => {
    if (!closing) return;
    const t = setTimeout(() => acknowledge(alert.id), EXIT_MS);
    return () => clearTimeout(t);
  }, [closing, acknowledge, alert.id]);

  useEffect(() => {
    if (!autoCloses || held || expanded || closing) return;
    const t = setTimeout(() => setClosing(true), AUTO_DISMISS_MS);
    return () => clearTimeout(t);
  }, [autoCloses, held, expanded, closing]);

  useEffect(() => {
    if (expanded) dialog.current?.focus();
    else if (wasExpanded.current) trigger.current?.focus();
    wasExpanded.current = expanded;
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExpanded(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [expanded]);

  const dismiss = () => {
    setExpanded(false);
    setClosing(true);
  };
  const endDrag = (clientY: number) => {
    if (dragStartY.current === null) return;
    swiped.current = dragStartY.current - clientY >= SWIPE_CLOSE_PX;
    dragStartY.current = null;
    setDragY(0);
    if (swiped.current) setClosing(true);
  };
  const kind = (
    <p className="flex items-center gap-gutter-md">
      <span className="rounded-full bg-band-accent px-gutter-lg py-gutter-xs text-body-md font-medium text-on-band-accent">
        {CATEGORY_LABEL[alert.category]}
      </span>
      <span className="text-body-md">{hhmm(alert.post.createdAt)}</span>
    </p>
  );

  return (
    <>
      <ScreenBand
        role="alert"
        tone="crimson"
        round="bottom"
        data-state={closing ? "closed" : "open"}
        aria-hidden={expanded || undefined}
        inert={expanded}
        style={dragY ? { transform: `translateY(${dragY}px)` } : undefined}
        onPointerEnter={() => setHeld(true)}
        onPointerLeave={() => setHeld(false)}
        onFocus={() => setHeld(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setHeld(false);
        }}
        onPointerDown={(e) => {
          dragStartY.current = e.clientY;
        }}
        onPointerMove={(e) => {
          if (dragStartY.current !== null) setDragY(Math.min(0, e.clientY - dragStartY.current));
        }}
        onPointerUp={(e) => endDrag(e.clientY)}
        onPointerCancel={() => {
          dragStartY.current = null;
          setDragY(0);
        }}
        className="fixed inset-x-0 top-0 z-30 flex touch-none select-none items-start gap-gutter-sm data-[state=closed]:animate-toast-out data-[state=open]:animate-toast-in"
      >
        <button
          ref={trigger}
          type="button"
          onClick={() => {
            if (swiped.current) return;
            setExpanded(true);
          }}
          className="flex flex-1 flex-col gap-gutter-sm text-left"
        >
          {kind}
          <span className="text-title-lg font-semibold text-band-accent">{alert.titleEn}</span>
        </button>
        <button type="button" aria-label="Dismiss" onClick={dismiss} className="flex min-h-touch min-w-touch items-center justify-center rounded-full">
          <CloseIcon />
        </button>
      </ScreenBand>
      {expanded && (
        <div className="fixed inset-0 z-40">
          <button type="button" aria-label="Close alert" onClick={() => setExpanded(false)} className="absolute inset-0 bg-scrim" />
          <ScreenBand
            ref={dialog}
            role="dialog"
            aria-modal="true"
            aria-label={alert.titleEn}
            tabIndex={-1}
            tone="crimson"
            round="bottom"
            className="relative flex max-h-5/6 animate-toast-in flex-col gap-gutter-md overflow-y-auto outline-none"
          >
            {kind}
            <p className="text-display-md-mobile font-semibold leading-tight text-band-accent">{alert.titleEn}</p>
            <AlertDetail alert={alert} />
            <Button variant="secondary" onClick={dismiss}>Dismiss</Button>
          </ScreenBand>
        </div>
      )}
    </>
  );
}

function CloseIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

const LONG_POST_CHARS = 140;
const LONG_POST_LINES = 4;

function OriginalPost({ post, quote }: { post: XPost; quote: string }) {
  const [open, setOpen] = useState(false);
  const text = post.text;
  const long = text.length > LONG_POST_CHARS || text.split("\n").length > LONG_POST_LINES;
  const at = quote && quote !== text ? text.indexOf(quote) : -1;
  return (
    <div role="group" aria-label="Original post" className="flex flex-col gap-gutter-xs rounded-md border border-current/40 p-gutter-md">
      <span className="text-body-sm font-medium opacity-80">@{post.handle}</span>
      <p
        lang="ko"
        className={`font-ko text-body-md whitespace-pre-line [overflow-wrap:anywhere] ${long && !open ? "line-clamp-6" : ""}`}
      >
        {at < 0 ? (
          text
        ) : (
          <>
            {text.slice(0, at)}
            <mark className="bg-transparent font-semibold text-inherit underline decoration-2 underline-offset-4">{quote}</mark>
            {text.slice(at + quote.length)}
          </>
        )}
      </p>
      {long && (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="min-h-touch w-fit text-body-md font-medium underline underline-offset-4"
        >
          {open ? "Show less" : "Show full post"}
        </button>
      )}
    </div>
  );
}

export function AlertDetail({ alert }: { alert: Alert }) {
  return (
    <div className="flex flex-col gap-gutter-md">
      <p className="text-body-md font-medium">{alert.summaryEn}</p>
      <OriginalPost post={alert.post} quote={alert.quote} />
      {alert.stock && <StockList stock={alert.stock} />}
      <a
        href={alert.post.url}
        target="_blank"
        rel="noreferrer"
        className="inline-flex min-h-touch w-fit items-center text-body-md font-medium underline underline-offset-4"
      >
        Open on X
      </a>
    </div>
  );
}

function StockList({ stock }: { stock: StockItem[] }) {
  return (
    <div className="flex flex-col gap-gutter-xs">
      <p className="text-body-md font-medium">MD stock</p>
      <ul className="flex flex-col gap-gutter-xs">
        {stock.map((s, i) => (
          <li key={i} className="flex flex-col">
            <span className="flex items-center gap-gutter-sm">
              <span className="flex-1 text-body-md">{s.item}</span>
              <Badge tone={s.status === "sold_out" ? "neutral" : "brand"}>{STOCK_LABEL[s.status]}</Badge>
            </span>
            <span lang="ko" className="font-ko text-body-md opacity-80">{s.quote}</span>
          </li>
        ))}
      </ul>
      {stock.some((s) => s.source === "image") && (
        <p className="text-body-md opacity-80">Read from the post image. Check the post.</p>
      )}
    </div>
  );
}
