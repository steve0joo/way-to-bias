import type { FC } from "react";
import { Card } from "@/components/ui/Card";
import type { Subscription, VenueId } from "@/types/contracts";

export type ArrivalScreenProps = {
  venueId: VenueId;
  subscription?: Subscription;
  onSubscribed(sub: Subscription): void;
};

export const ArrivalScreen: FC<ArrivalScreenProps> = () => (
  <Card>
    <h1 className="text-title-lg">You&apos;ve arrived</h1>
  </Card>
);
