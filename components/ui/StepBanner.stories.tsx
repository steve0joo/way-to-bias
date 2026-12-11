import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { StepBanner } from "./StepBanner";

const meta = { title: "범위 안 (카탈로그)/StepBanner", component: StepBanner } satisfies Meta<typeof StepBanner>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { current: 5, total: 10, title: "Board the train", lineColor: "#996CAC" } };
