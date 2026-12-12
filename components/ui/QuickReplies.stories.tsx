import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { QuickReplies } from "./QuickReplies";

const meta = { title: "범위 안 (카탈로그)/QuickReplies", component: QuickReplies } satisfies Meta<typeof QuickReplies>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { options: [{ label: "Standing", onSelect: () => {} }, { label: "Reserved seat", onSelect: () => {} }] },
};
