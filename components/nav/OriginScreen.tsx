"use client";

import sampleRouteJson from "@/mocks/route.gwanghwamun-kspo.json";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { Origin, Route, VenueId } from "@/types/contracts";

export type OriginScreenProps = {
  venueId: VenueId;
  onRoute(origin: Origin, route: Route): void;
};

const sampleRoute = sampleRouteJson as Route;

export function OriginScreen({ onRoute }: OriginScreenProps) {
  return (
    <Card className="flex flex-col gap-gutter-md">
      <h1 className="text-title-lg">Where are you starting?</h1>
      <Button onClick={() => onRoute(sampleRoute.origin, sampleRoute)}>Use sample route</Button>
    </Card>
  );
}
