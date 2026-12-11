"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { Alert, AlertCategory, StockItem, StockStatus, Subscription } from "@/types/contracts";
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

export function AlertBanner({ subscription, pollSeconds = 60 }: AlertBannerProps) {
  const polling = useAlertPolling(subscription, { intervalMs: pollSeconds * 1000 });
  const [open, setOpen] = useState(false);

  if (!subscription || polling.status === "off") return null;

  if (polling.status === "paused") {
    return (
      <Card role="status" className="flex items-center justify-between gap-gutter-sm">
        <p className="text-body-sm font-semibold">Alerts paused</p>
        <Button variant="secondary" onClick={polling.retry}>Retry</Button>
      </Card>
    );
  }

  const latest = polling.fresh[0];
  if (!latest) {
    return (
      <Card role="status">
        <p className="text-body-sm text-on-surface-variant">
          {polling.checkedAt ? `Watching @${subscription.handle} · checked ${hhmm(polling.checkedAt)}` : `Watching @${subscription.handle}`}
        </p>
      </Card>
    );
  }

  return (
    <Card role="alert" className="flex flex-col gap-gutter-sm">
      <button type="button" onClick={() => setOpen((o) => !o)} className="flex items-center gap-gutter-sm text-left">
        <Badge tone="brand">{CATEGORY_LABEL[latest.category]}</Badge>
        <span className="flex-1 text-body-md font-semibold">{latest.titleEn}</span>
        <span className="text-body-sm text-on-surface-variant">{hhmm(latest.post.createdAt)}</span>
      </button>
      {open && <AlertDetail alert={latest} />}
      <Button
        variant="ghost"
        onClick={() => {
          setOpen(false);
          polling.acknowledge(latest.id);
        }}
      >
        Dismiss
      </Button>
    </Card>
  );
}

export function AlertDetail({ alert }: { alert: Alert }) {
  return (
    <div className="flex flex-col gap-gutter-xs">
      <blockquote lang="ko" className="border-l-2 border-outline-variant pl-gutter-sm text-body-md">{alert.quote}</blockquote>
      <p className="text-body-sm text-on-surface">{alert.summaryEn}</p>
      {alert.stock && <StockList stock={alert.stock} />}
      <a href={alert.post.url} target="_blank" rel="noreferrer" className="text-body-sm font-semibold text-primary">Open on X</a>
    </div>
  );
}

function StockList({ stock }: { stock: StockItem[] }) {
  return (
    <div className="flex flex-col gap-gutter-xs">
      <p className="text-body-sm font-semibold">MD stock</p>
      <ul className="flex flex-col gap-gutter-xs">
        {stock.map((s, i) => (
          <li key={i} className="flex flex-col">
            <span className="flex items-center gap-gutter-sm">
              <span className="flex-1 text-body-md">{s.item}</span>
              <Badge tone={s.status === "sold_out" ? "neutral" : "brand"}>{STOCK_LABEL[s.status]}</Badge>
            </span>
            <span lang="ko" className="text-body-sm text-on-surface-variant">{s.quote}</span>
          </li>
        ))}
      </ul>
      {stock.some((s) => s.source === "image") && (
        <p className="text-body-sm text-on-surface-variant">Read from the post image. Check the post.</p>
      )}
    </div>
  );
}
