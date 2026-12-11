import type { ReactNode } from "react";

type Tone = "neutral" | "success" | "warning" | "error" | "brand";
const tones: Record<Tone, string> = {
  neutral: "bg-surface-high text-on-surface-variant",
  success: "bg-verdict-follow-bg text-verdict-follow-text",
  warning: "bg-verdict-both-bg text-verdict-both-text",
  error: "bg-verdict-not-this-way-bg text-verdict-not-this-way-text",
  brand: "bg-secondary-container text-on-secondary-container",
};

/** 용도: 짧은 상태·카테고리 표시 ("Ignored", 알림 카테고리, 번호). 카탈로그 badge-success/warning/error/numeric. */
export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span data-tone={tone} className={`inline-flex items-center rounded-sm px-gutter-sm py-gutter-xs text-label-md font-semibold ${tones[tone]}`}>
      {children}
    </span>
  );
}
