import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { AppHeader } from "./AppHeader";

const meta = { title: "범위 안 (카탈로그)/AppHeader", component: AppHeader } satisfies Meta<typeof AppHeader>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { title: "Way to My Bias", subtitle: "Transit Guide" } };
