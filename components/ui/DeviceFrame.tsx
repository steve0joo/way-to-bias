import type { ReactNode } from "react";

export const DEVICE_FRAME_ID = "device-frame";

export function DeviceFrame({ children }: { children: ReactNode }) {
  return (
    <div id={DEVICE_FRAME_ID} className="device-frame">
      <div className="device-screen">{children}</div>
    </div>
  );
}
