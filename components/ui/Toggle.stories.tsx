import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Toggle } from "./Toggle";

const meta = { title: "범위 안 (카탈로그)/Toggle", component: Toggle } satisfies Meta<typeof Toggle>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { label: "Simulated walk", checked: true, onChange: () => {} } };
