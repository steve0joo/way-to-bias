import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import type { DemoSettings } from "@/lib/state/storage";

export type DemoMenuProps = {
  open: boolean;
  onClose(): void;
  settings: DemoSettings;
  onChange(s: DemoSettings): void;
  onReset(): void;
};

const SIM_SEGMENT_CHOICES: readonly DemoSettings["simSegmentSec"][] = [3, 6, 12];
const ALERT_POLL_CHOICES: readonly DemoSettings["alertPollSec"][] = [30, 60];

function SecondsGroup<T extends number>({
  label,
  choices,
  value,
  onPick,
}: {
  label: string;
  choices: readonly T[];
  value: T;
  onPick(seconds: T): void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-gutter-sm">
      <p className="text-label-md text-on-surface-variant">{label}</p>
      <div className="flex gap-gutter-sm">
        {choices.map((seconds) => (
          <Button
            key={seconds}
            variant={seconds === value ? "primary" : "outline"}
            aria-pressed={seconds === value}
            onClick={() => onPick(seconds)}
          >
            {seconds} s
          </Button>
        ))}
      </div>
    </div>
  );
}

export function DemoMenu({ open, onClose, settings, onChange, onReset }: DemoMenuProps) {
  return (
    <BottomSheet open={open} onClose={onClose} title="Presenter menu">
      <div className="flex flex-col gap-gutter-lg">
        <SecondsGroup
          label="Simulated segment length"
          choices={SIM_SEGMENT_CHOICES}
          value={settings.simSegmentSec}
          onPick={(simSegmentSec) => onChange({ ...settings, simSegmentSec })}
        />
        <SecondsGroup
          label="Alert check interval"
          choices={ALERT_POLL_CHOICES}
          value={settings.alertPollSec}
          onPick={(alertPollSec) => onChange({ ...settings, alertPollSec })}
        />
        <Button variant="secondary" onClick={onReset}>
          Reset
        </Button>
      </div>
    </BottomSheet>
  );
}
