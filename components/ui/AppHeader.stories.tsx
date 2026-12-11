import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { AppHeader } from "./AppHeader";

const meta = { title: "범위 밖 (요청으로 추가)/AppHeader", component: AppHeader } satisfies Meta<typeof AppHeader>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { title: "Road to Bias", subtitle: "Transit Guide" } };
