"use client";

import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/Card";
import { FieldDescription, FieldError, FieldLegend, FieldSet } from "@/components/ui/Field";
import { Separator } from "@/components/ui/Separator";
import { Toast } from "@/components/ui/Toast";
import { ButtonGroup } from "@/components/ui/ButtonGroup";
import { StatusDot, Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/Tooltip";
import { Avatar } from "@/components/ui/Avatar";
import { Item, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/Item";
import { Skeleton, SkeletonShape } from "@/components/ui/Skeleton";
import { DisplayTitle } from "@/components/ui/DisplayTitle";
import { ErrorState } from "@/components/ui/ErrorState";
import { KoSignChip } from "@/components/ui/KoSignChip";
import { ScreenBand } from "@/components/ui/ScreenBand";
import { StaffPhraseCard } from "@/components/ui/StaffPhraseCard";
import { FollowUp } from "@/components/arrival/FollowUp";
import { ChatBubble, ChatBubbleAside } from "@/components/ui/ChatBubble";
import { ChatComposer } from "@/components/ui/ChatComposer";
import { Marker, MarkerContent } from "@/components/ui/Marker";
import { ChoiceItem, ChoiceItemContent, ChoiceItemDescription, ChoiceItemGroup, ChoiceItemMedia, ChoiceItemTitle } from "@/components/ui/ChoiceItem";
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
      <Card tone="outline" className="flex flex-col gap-gutter-lg">
        <CardHeader>
          <CardTitle>Your ticket</CardTitle>
          <CardDescription>Card · outline</CardDescription>
        </CardHeader>
        <CardContent>
          <FieldSet role="radiogroup">
            <FieldLegend>What kind of ticket do you have?</FieldLegend>
            <label className="flex items-center gap-gutter-sm text-body-md"><input type="radio" name="dev-seat" /> Standing</label>
          </FieldSet>
          <FieldDescription>Field description</FieldDescription>
          <FieldError>Field error</FieldError>
        </CardContent>
        <Separator />
        <div className="relative h-24 overflow-hidden rounded-xl bg-band-tint">
          <Toast label="Signs" className="absolute inset-x-gutter-lg top-gutter-lg">
            <p className="w-fit rounded-full bg-surface px-gutter-lg py-gutter-xs text-label-md font-semibold">Leave through Exit 8</p>
          </Toast>
        </div>
        <Tooltip>
          <TooltipTrigger className="text-label-md font-medium">
            <StatusDot tone="live" />
            Alerts on
          </TooltipTrigger>
          <TooltipContent>Watching @NOVA9_official for new posts. Last checked 16:02.</TooltipContent>
        </Tooltip>
        <CardFooter className="text-body-sm">Card footer</CardFooter>
      </Card>
      <ButtonGroup aria-label="Is this the official account?">
        <Button size="lg">Yes, subscribe</Button>
        <Button variant="outline">Back to results</Button>
        <Button variant="outline">Skip for now</Button>
      </ButtonGroup>
      <Separator label="or" />
      <ItemGroup aria-label="Item list">
        <Item>
          <ItemMedia>
            <Avatar src={null} name="NOVA9" />
          </ItemMedia>
          <ItemContent>
            <ItemTitle>NOVA9 (노바나인)</ItemTitle>
            <ItemDescription>@NOVA9_official</ItemDescription>
          </ItemContent>
        </Item>
        <Item>
          <SkeletonShape className="size-10 rounded-full" />
          <ItemContent>
            <Skeleton lines={2} />
          </ItemContent>
        </Item>
      </ItemGroup>
      <Card className="flex flex-col gap-gutter-md">
        <Button>Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="outline">Outline</Button>
        <Button variant="tonal">Tonal</Button>
        <Button pending pendingText="Searching…">Search</Button>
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
        <ChatBubbleAside>
          <QuickReplies options={[{ label: "Standing", onSelect: () => {} }, { label: "Reserved seat", onSelect: () => {} }]} />
        </ChatBubbleAside>
        <ChatBubble role="user">Standing</ChatBubble>
        <ChatBubble role="assistant">
          <TypingIndicator />
        </ChatBubble>
        <ChatComposer onSend={() => {}} placeholder="Ask about the venue…" />
      </Card>
      <div className="flex flex-col gap-gutter-md rounded-xl border border-outline-variant bg-surface p-gutter-lg">
        <ChatBubble role="assistant">
          <div className="flex flex-col gap-gutter-sm">
            <p>What does your ticket order page say: mobile, on-site pickup, or delivery?</p>
            <FollowUp ask="ticketMethod" answer={() => {}} />
          </div>
        </ChatBubble>
        <ChatBubble role="assistant">
          <div className="flex flex-col gap-gutter-sm">
            <p>Which date are you attending?</p>
            <FollowUp ask="visitDate" dates={["2026-11-13", "2026-11-14", "2026-11-15"]} answer={() => {}} />
          </div>
        </ChatBubble>
        <ChatBubble role="assistant">
          <div className="flex flex-col gap-gutter-sm">
            <p>What&apos;s your standing entry number? It&apos;s on your ticket.</p>
            <FollowUp ask="standing_number" answer={() => {}} />
          </div>
        </ChatBubble>
      </div>
      <ChoiceItemGroup>
        {[false, true].map((selected, i) => (
          <ChoiceItem key={i} selected={selected}>
            <div className="flex items-start gap-gutter-md p-gutter-md">
              <ChoiceItemMedia>{i + 1}</ChoiceItemMedia>
              <ChoiceItemContent>
                <ChoiceItemTitle>{selected ? "Lockers" : "Restroom"}</ChoiceItemTitle>
                <ChoiceItemDescription>Next to Gate 3 on the 1st floor</ChoiceItemDescription>
              </ChoiceItemContent>
            </div>
          </ChoiceItem>
        ))}
      </ChoiceItemGroup>
      <Separator />
      <StaffPhraseCard ko="마천 가는 열차 타는 곳이 어디예요?" en="Where do I board the train to Macheon?" />
      <StaffPhraseCard trigger="button" ko="마천 가는 열차 타는 곳이 어디예요?" en="Where do I board the train to Macheon?" />
      <Card className="flex flex-col gap-gutter-sm">
        <p className="font-billboard text-billboard-xl uppercase">48 min</p>
        <p className="font-billboard text-billboard-lg uppercase">48 min</p>
        <p className="text-fluid-title font-semibold">Fluid title</p>
        <p className="text-fluid-body">Fluid body</p>
        <p className="text-fluid-label text-on-surface-variant">Fluid label</p>
        <span className="aspect-3/4 w-poster-thumb rounded-md border border-outline-variant" />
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
