import { useSyncExternalStore, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { DEVICE_FRAME_ID } from "./DeviceFrame";

const subscribeNever = () => () => {};
const findDeviceFrame = () => document.getElementById(DEVICE_FRAME_ID) ?? undefined;
const findNothing = () => undefined;

export function BottomSheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const frame = useSyncExternalStore(subscribeNever, findDeviceFrame, findNothing);

  return (
    <Dialog.Root open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <Dialog.Portal container={frame}>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-scrim data-[state=open]:animate-scrim-in data-[state=closed]:animate-scrim-out" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-40 max-h-[85%] w-full overflow-y-auto rounded-t-screen bg-surface-container p-section pb-sheet-bottom data-[state=open]:animate-sheet-in data-[state=closed]:animate-sheet-out"
        >
          <div className="mb-gutter-lg flex items-center justify-between">
            <Dialog.Title className="font-display text-title-lg font-semibold text-on-surface">{title}</Dialog.Title>
            <Dialog.Close className="min-h-touch px-gutter-md text-body-md font-medium text-primary">Close</Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
