import { Button } from "@/components/ui/Button";

export function RouteCompleteScreen({ destination, onBack }: { destination: string; onBack(): void }) {
  return (
    <section className="flex min-h-dvh flex-col justify-center gap-gutter-lg p-section">
      <p className="text-label-md font-semibold uppercase text-primary">Route complete</p>
      <h1 className="text-headline-lg font-semibold">You arrived at {destination}.</h1>
      <p className="text-body-md text-on-surface-variant">You can return to the venue guide if you need more help.</p>
      <Button variant="secondary" onClick={onBack}>Back to venue guide</Button>
    </section>
  );
}
