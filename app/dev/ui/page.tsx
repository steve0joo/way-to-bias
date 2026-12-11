"use client";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/Input";
import { KoSignChip } from "@/components/ui/KoSignChip";
import { PhotoButton } from "@/components/ui/PhotoButton";
import { StaffPhraseCard } from "@/components/ui/StaffPhraseCard";
import { VerdictBanner } from "@/components/ui/VerdictBanner";
import type { SignVerdict } from "@/types/contracts";

const verdicts: SignVerdict[] = ["FOLLOW", "NOT_THIS_WAY", "BOTH_LISTED", "NO_TARGET", "UNREADABLE"];

export default function DevUiPage() {
  return (
    <main className="mx-auto flex w-full max-w-[390px] flex-col gap-section p-page-margin">
      <h1 className="font-display text-headline-md font-bold">UI catalog</h1>
      <Card className="flex flex-col gap-gutter-md">
        <Button>Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="ghost">Ghost</Button>
      </Card>
      <Card className="flex flex-col gap-gutter-sm">
        <PhotoButton source="camera" label="Scan your poster" onFile={() => {}} />
        <PhotoButton source="library" label="Choose a photo" onFile={() => {}} />
      </Card>
      <div data-theme="light" className="flex flex-col gap-gutter-sm rounded-lg bg-background p-gutter-lg text-on-surface">
        <PhotoButton source="library" variant="soft" label="Choose a photo" onFile={() => {}} />
        <Button variant="soft">Sample poster</Button>
        <Input label="Or paste a ticket link" value="" onChange={() => {}} />
      </div>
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
