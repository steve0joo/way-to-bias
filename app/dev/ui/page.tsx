"use client";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ErrorState } from "@/components/ui/ErrorState";
import { KoSignChip } from "@/components/ui/KoSignChip";
import { StaffPhraseCard } from "@/components/ui/StaffPhraseCard";
import { VerdictBanner } from "@/components/ui/VerdictBanner";
import type { SignVerdict } from "@/types/contracts";

const verdicts: SignVerdict[] = ["FOLLOW", "NOT_THIS_WAY", "BOTH_LISTED", "NO_TARGET", "UNREADABLE"];

export default function DevUiPage() {
  return (
    <main className="mx-auto flex w-full max-w-[390px] flex-col gap-section p-page-margin">
      <h1 className="font-billboard text-billboard uppercase">UI catalog</h1>
      <ul aria-label="Accent colors" className="grid grid-cols-5 gap-gutter-sm text-label-md font-semibold">
        <li className="rounded-lg bg-accent-yellow p-gutter-sm text-on-surface">yellow</li>
        <li className="rounded-lg bg-accent-papaya p-gutter-sm text-on-surface">papaya</li>
        <li className="rounded-lg bg-accent-candy p-gutter-sm text-on-surface">candy</li>
        <li className="rounded-lg bg-band-aubergine p-gutter-sm text-on-primary">aubergine</li>
        <li className="rounded-lg bg-band-crimson p-gutter-sm text-on-primary">crimson</li>
      </ul>
      <Card className="flex flex-col gap-gutter-md">
        <Button>Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="ghost">Ghost</Button>
      </Card>
      <Card className="flex flex-wrap gap-gutter-sm">
        <KoSignChip kind="follow" ko="마천행" en="Macheon" />
        <KoSignChip kind="avoid" ko="하남검단산행" en="Hanam Geomdansan" />
        <KoSignChip kind="avoid" ko="방화 방면" />
      </Card>
      <StaffPhraseCard ko="마천 가는 열차 타는 곳이 어디예요?" en="Where do I board the train to Macheon?" />
      <ErrorState
        message="X search isn't responding right now."
        onRetry={() => {}}
        staffPhrase={{ ko: "도움이 필요해요. 안내 데스크가 어디예요?", en: "I need help. Where is the information desk?" }}
      />
      {verdicts.map((v) => (
        <VerdictBanner key={v} verdict={v} />
      ))}
    </main>
  );
}
