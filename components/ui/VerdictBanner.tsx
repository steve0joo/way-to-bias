import type { SignVerdict } from "@/types/contracts";

const verdicts: Record<SignVerdict, { text: string; tone: string; cls: string }> = {
  FOLLOW: { text: "Follow this sign", tone: "follow", cls: "bg-verdict-follow-bg text-verdict-follow-text" },
  NOT_THIS_WAY: { text: "Not this way", tone: "not-this-way", cls: "bg-verdict-not-this-way-bg text-verdict-not-this-way-text" },
  BOTH_LISTED: { text: "This sign shows both ways", tone: "both", cls: "bg-verdict-both-bg text-verdict-both-text" },
  NO_TARGET: { text: "No sign for your direction here", tone: "neutral", cls: "bg-verdict-neutral-bg text-verdict-neutral-text" },
  UNREADABLE: { text: "Can't read this sign", tone: "neutral", cls: "bg-verdict-neutral-bg text-verdict-neutral-text" },
};

export function VerdictBanner({ verdict }: { verdict: SignVerdict }) {
  const v = verdicts[verdict];
  return (
    <div role="status" data-tone={v.tone} className={`rounded-xl p-section font-billboard text-billboard uppercase text-balance ${v.cls}`}>
      {v.text}
    </div>
  );
}
