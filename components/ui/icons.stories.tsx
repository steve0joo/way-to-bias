import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { BellIcon, CameraIcon, CheckCircleIcon, ChevronRightIcon, ExternalLinkIcon, MapIcon, MegaphoneIcon, PhotoIcon, SendIcon, ShieldIcon } from "./icons";

const meta = { title: "범위 안 (카탈로그)/Icons", component: PhotoIcon } satisfies Meta<typeof PhotoIcon>;
export default meta;
type Story = StoryObj<typeof meta>;

export const All: Story = {
  render: () => (
    <div className="flex gap-gutter-lg text-primary">
      <PhotoIcon className="size-10" />
      <CameraIcon className="size-10" />
      <ShieldIcon className="size-10" />
      <CheckCircleIcon className="size-10" />
      <ChevronRightIcon className="size-10" />
      <ExternalLinkIcon className="size-10" />
      <SendIcon className="size-10" />
      <MapIcon className="size-10" />
      <MegaphoneIcon className="size-10" />
      <BellIcon className="size-10" />
    </div>
  ),
};
