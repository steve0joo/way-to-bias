import { Button } from "./Button";
import { StaffPhraseCard } from "./StaffPhraseCard";

export function ErrorState({
  message,
  onRetry,
  staffPhrase,
}: {
  message: string;
  onRetry?: () => void;
  staffPhrase?: { ko: string; en: string };
}) {
  return (
    <div role="alert" className="flex flex-col gap-gutter-md rounded-lg bg-error-container p-section text-on-error-container">
      <p className="text-body-md font-semibold">{message}</p>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>Retry</Button>
      )}
      {staffPhrase && <StaffPhraseCard {...staffPhrase} />}
    </div>
  );
}
