import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { SignComparisonCard } from "./SignComparisonCard";

const meta = { title: "범위 안 (카탈로그)/SignComparisonCard", component: SignComparisonCard } satisfies Meta<typeof SignComparisonCard>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { detected: "방화", lookFor: "마천" } };
