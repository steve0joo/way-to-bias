"use client";

import posterMatched from "@/mocks/poster.matched.json";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { PosterReadResult, VenueId } from "@/types/contracts";

export type PosterScreenProps = {
  onConfirmed(venueId: VenueId, poster: PosterReadResult): void;
};

const samplePoster = posterMatched as PosterReadResult & { venueId: VenueId };

export function PosterScreen({ onConfirmed }: PosterScreenProps) {
  return (
    <Card className="flex flex-col gap-gutter-md">
      <h1 className="text-title-lg">Find your venue</h1>
      <Button onClick={() => onConfirmed(samplePoster.venueId, samplePoster)}>Use sample poster</Button>
    </Card>
  );
}
