import { Card } from "@/components/ui/Card";
import type { Subscription } from "@/types/contracts";

export type AlertBannerProps = {
  subscription?: Subscription;
  pollSeconds?: number;
};

export function AlertBanner({ subscription }: AlertBannerProps) {
  if (!subscription) return null;
  return (
    <Card>
      <p className="text-body-sm">Watching @{subscription.handle}</p>
    </Card>
  );
}
