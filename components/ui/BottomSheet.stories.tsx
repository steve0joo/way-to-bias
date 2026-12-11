import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { BottomSheet } from "./BottomSheet";

const meta = { title: "범위 안 (카탈로그)/BottomSheet", component: BottomSheet } satisfies Meta<typeof BottomSheet>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { open: true, onClose: () => {}, title: "Check a sign", children: "Sheet content" } };
