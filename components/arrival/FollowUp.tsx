import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { QuickReplies } from "@/components/ui/QuickReplies";
import { ASK_TEXT } from "@/lib/agent/asks";
import type { AgentAsk, FanProfile } from "@/types/contracts";

type Choice = { label: string; patch: Partial<FanProfile>; reply: string };

const DATE_LABEL = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
const NUMBERS_ONLY = "Use numbers only, like 120.";

function dateLabel(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? isoDate : DATE_LABEL.format(date);
}

function fixed(label: string, patch: Partial<FanProfile>): Choice {
  return { label, patch, reply: label };
}

function choicesFor(ask: AgentAsk, dates?: string[]): Choice[] {
  if (ask === "seat") return [fixed("Standing", { seat: "standing" }), fixed("Reserved seat", { seat: "reserved" })];
  if (ask === "wants_goods") return [fixed("Yes", { wantsGoods: true }), fixed("No", { wantsGoods: false })];
  if (ask === "ticketMethod") return [fixed("Mobile", { ticketMethod: "mobile" }), fixed("On-site pickup", { ticketMethod: "pickup" }), fixed("Delivered", { ticketMethod: "delivered" })];
  if (ask === "visitDate" && dates?.length) return dates.map((visitDate) => ({ label: dateLabel(visitDate), patch: { visitDate }, reply: visitDate }));
  return [];
}

export function FollowUp({ ask, dates, answer }: {
  ask: AgentAsk; dates?: string[]; answer(change: Partial<FanProfile>, label: string): void;
}) {
  const [value, setValue] = useState("");
  if (ask === "clarify") return null;
  const choices = choicesFor(ask, dates);
  if (choices.length) {
    return <QuickReplies label={ASK_TEXT[ask]} options={choices.map((c) => ({ label: c.label, onSelect: () => answer(c.patch, c.reply) }))} />;
  }
  const number = ask === "standing_number";
  const trimmed = value.trim();
  const badNumber = number && trimmed !== "" && (!/^\d+$/.test(trimmed) || !Number(trimmed));
  return (
    <form
      className="flex flex-col"
      onSubmit={(e) => {
        e.preventDefault();
        if (!trimmed || badNumber) return;
        answer(ask === "visitDate" ? { visitDate: dates?.includes(trimmed) ? trimmed : undefined } : number ? { standingNumber: Number(trimmed) } : { [ask]: trimmed }, value);
      }}
    >
      <Input
        label={ASK_TEXT[ask]}
        hideLabel
        error={badNumber ? NUMBERS_ONLY : undefined}
        type={ask === "visitDate" ? "date" : "text"}
        inputMode={number ? "numeric" : undefined}
        enterKeyHint="send"
        autoComplete="off"
        placeholder={number ? "e.g. 120" : undefined}
        maxLength={number ? 5 : 60}
        value={value}
        onChange={setValue}
        action={<Button type="submit" size="sm" className="shrink-0" disabled={!trimmed || badNumber}>Continue</Button>}
      />
    </form>
  );
}
