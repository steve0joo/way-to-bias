import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { SegmentedProgress } from "./SegmentedProgress";

const meta = { title: "범위 밖 (요청으로 추가)/SegmentedProgress", component: SegmentedProgress } satisfies Meta<typeof SegmentedProgress>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { segments: [{ label: "Walk", weight: 1 }, { label: "Subway", weight: 3 }] } };
