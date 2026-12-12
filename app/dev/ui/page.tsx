"use client";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DisplayTitle } from "@/components/ui/DisplayTitle";
import { ErrorState } from "@/components/ui/ErrorState";
import { KoSignChip } from "@/components/ui/KoSignChip";
import { ScreenBand } from "@/components/ui/ScreenBand";
import { StaffPhraseCard } from "@/components/ui/StaffPhraseCard";
import { ChatBubble } from "@/components/ui/ChatBubble";
import { ChatComposer } from "@/components/ui/ChatComposer";
import { Marker, MarkerContent } from "@/components/ui/Marker";
import { Item, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/Item";
import { Separator } from "@/components/ui/Separator";
import { QuickReplies } from "@/components/ui/QuickReplies";
import { TypingIndicator } from "@/components/ui/TypingIndicator";
import { StepProgress } from "@/components/ui/StepProgress";
import { VerdictBanner } from "@/components/ui/VerdictBanner";
import type { SignVerdict } from "@/types/contracts";

const verdicts: SignVerdict[] = ["FOLLOW", "NOT_THIS_WAY", "BOTH_LISTED", "NO_TARGET", "UNREADABLE"];

export default function DevUiPage() {
  return (
    <main className="mx-auto flex w-full max-w-[390px] flex-col gap-section p-page-margin">
      <h1 className="font-display text-headline-md font-bold">UI catalog</h1>
      <ScreenBand round="all" className="flex flex-col gap-gutter-lg">
        <StepProgress current={6} total={10} label="Line 5" />
        <DisplayTitle as="h2">Board the train</DisplayTitle>
        <Button variant="inverse" size="lg">Inverse large</Button>
      </ScreenBand>
      <ScreenBand tone="crimson" round="all" className="text-title-md font-semibold">
        On-site MD sales: booth info posted
      </ScreenBand>
      <Card className="flex flex-col gap-gutter-md">
        <Button>Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="secondary" size="sm">Small</Button>
      </Card>
      <Card className="flex flex-wrap gap-gutter-sm">
        <KoSignChip kind="follow" ko="마천행" en="Macheon" />
        <KoSignChip kind="avoid" ko="하남검단산행" en="Hanam Geomdansan" />
        <KoSignChip kind="avoid" ko="방화 방면" />
      </Card>
      <Card className="flex flex-col gap-gutter-sm">
        <Marker variant="separator">
          <MarkerContent>Arrived</MarkerContent>
        </Marker>
        <ChatBubble role="assistant">Is your ticket standing or a reserved seat?</ChatBubble>
        <QuickReplies options={[{ label: "Standing", onSelect: () => {} }, { label: "Reserved seat", onSelect: () => {} }]} />
        <ChatBubble role="user">Standing</ChatBubble>
        <ChatBubble role="assistant">
          <TypingIndicator />
        </ChatBubble>
        <ChatComposer onSend={() => {}} placeholder="Ask about the venue…" />
      </Card>
      <ItemGroup>
        {[false, true].map((selected, i) => (
          <Item key={i} selected={selected}>
            <div className="flex items-start gap-gutter-md p-gutter-md">
              <ItemMedia>{i + 1}</ItemMedia>
              <ItemContent>
                <ItemTitle>{selected ? "Lockers" : "Restroom"}</ItemTitle>
                <ItemDescription>Next to Gate 3 on the 1st floor</ItemDescription>
              </ItemContent>
            </div>
          </Item>
        ))}
      </ItemGroup>
      <Separator />
      <StaffPhraseCard ko="마천 가는 열차 타는 곳이 어디예요?" en="Where do I board the train to Macheon?" />
      <StaffPhraseCard trigger="button" ko="마천 가는 열차 타는 곳이 어디예요?" en="Where do I board the train to Macheon?" />
      <Card className="flex flex-col gap-gutter-sm">
        <p className="font-billboard text-billboard-xl uppercase">48 min</p>
        <p className="font-billboard text-billboard-lg uppercase">48 min</p>
        <div className="flex h-touch overflow-hidden rounded-md">
          <span className="flex-1 bg-art-accent-deep" />
          <span className="flex-1 bg-art-accent-pale" />
          <span className="flex-1 bg-art-aubergine-deep" />
          <span className="flex-1 bg-art-aubergine-mid" />
          <span className="flex-1 bg-art-aubergine-soft" />
          <span className="flex-1 bg-art-papaya-deep" />
          <span className="flex-1 bg-art-papaya-pale" />
          <span className="flex-1 bg-art-candy-deep" />
          <span className="flex-1 bg-art-candy-deeper" />
          <span className="flex-1 bg-art-candy-pale" />
          <span className="flex-1 bg-art-steel" />
          <span className="flex-1 bg-art-steel-soft" />
          <span className="flex-1 bg-art-steel-pale" />
          <span className="flex-1 bg-art-steel-paler" />
          <span className="flex-1 bg-art-steel-palest" />
          <span className="flex-1 bg-art-ink-soft" />
          <span className="flex-1 bg-art-ink-softer" />
        </div>
      </Card>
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
