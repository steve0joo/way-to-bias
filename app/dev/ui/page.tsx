import { notFound } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ErrorState } from "@/components/ui/ErrorState";
import { KoSignChip } from "@/components/ui/KoSignChip";
import { StaffPhraseCard } from "@/components/ui/StaffPhraseCard";
import { VerdictBanner } from "@/components/ui/VerdictBanner";
import type { SignVerdict } from "@/types/contracts";

const verdicts: SignVerdict[] = ["FOLLOW", "NOT_THIS_WAY", "BOTH_LISTED", "NO_TARGET", "UNREADABLE"];

// 개발용 부품 목록 (CLAUDE.md 디자인 시스템). 배포 환경에서는 숨긴다.
export default function DevUiPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main className="mx-auto flex w-full max-w-[390px] flex-col gap-section p-page-margin">
      <h1 className="font-display text-headline-md font-bold">UI catalog</h1>
      <Card className="flex flex-col gap-gutter-md">
        <Button>Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="ghost">Ghost</Button>
      </Card>
      <Card className="flex flex-wrap gap-gutter-sm">
        <KoSignChip kind="follow" ko="마천행" en="Macheon" />
        <KoSignChip kind="avoid" ko="하남검단산행" en="Hanam Geomdansan" />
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
