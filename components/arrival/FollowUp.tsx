import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { ASK_TEXT } from "@/lib/agent/asks";
import type { AgentAsk, FanProfile } from "@/types/contracts";

export function FollowUp({ ask, dates, answer }: {
  ask: AgentAsk; dates?: string[]; answer(change: Partial<FanProfile>, label: string): void;
}) {
  const [value, setValue] = useState("");
  const choices: [string, Partial<FanProfile>][] = [];
  if (ask === "seat") choices.push(["Standing",{ seat: "standing" }], ["Reserved seat",{ seat: "reserved" }]);
  if (ask === "wants_goods") choices.push(["Yes",{ wantsGoods: true }], ["No",{ wantsGoods: false }]);
  if (ask === "ticketMethod") choices.push(["Mobile",{ticketMethod:"mobile"}], ["On-site pickup",{ticketMethod:"pickup"}], ["Delivered",{ticketMethod:"delivered"}]);
  if (ask === "visitDate" && dates?.length) for (const visitDate of dates) choices.push([visitDate,{ visitDate }]);
  if (ask === "clarify") return null;
  if (choices.length) return <div className="flex flex-wrap gap-gutter-xs">
    {choices.map(([label, patch]) => <Button key={label} variant="secondary" onClick={() => answer(patch,label)}>{label}</Button>)}
  </div>;
  const number = ask === "standing_number";
  return <form className="flex flex-col gap-gutter-xs" onSubmit={e => {
    e.preventDefault();
    if (value.trim()) answer(ask === "visitDate" ? { visitDate: dates?.includes(value) ? value : undefined } : number ? { standingNumber: Number(value) } : { [ask]: value.trim() }, value);
  }}>
    <Input label={ASK_TEXT[ask]} type={ask === "visitDate" ? "date" : "text"} maxLength={number ? 5 : 60} value={value} onChange={setValue} />
    <Button type="submit" disabled={!value.trim() || (number && (!/^\d+$/.test(value) || !Number(value)))}>Continue</Button>
  </form>;
}
