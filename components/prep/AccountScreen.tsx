"use client";

import accounts from "@/mocks/x.accounts.json";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { Subscription, VenueId, XAccountSearchResult } from "@/types/contracts";

export type AccountScreenProps = {
  venueId: VenueId;
  query: string | null;
  onSubscribed(sub: Subscription): void;
  onSkip(): void;
};

const sampleAccount = (accounts as XAccountSearchResult).candidates[0];

export function AccountScreen({ venueId, onSubscribed, onSkip }: AccountScreenProps) {
  function subscribe() {
    onSubscribed({
      userId: sampleAccount.userId,
      handle: sampleAccount.handle,
      displayName: sampleAccount.displayName,
      venueId,
      subscribedAt: new Date().toISOString(),
    });
  }

  return (
    <Card className="flex flex-col gap-gutter-md">
      <h1 className="text-title-lg">@{sampleAccount.handle}</h1>
      <Button onClick={subscribe}>Subscribe</Button>
      <Button variant="ghost" onClick={() => onSkip()}>
        Skip for now
      </Button>
    </Card>
  );
}
