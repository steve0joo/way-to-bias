import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Input } from "./Input";

const meta = { title: "범위 안 (카탈로그)/Input", component: Input } satisfies Meta<typeof Input>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { label: "Search a place", value: "", onChange: () => {} } };
export const Light: Story = {
  args: { label: "Or paste a ticket link", value: "", onChange: () => {}, tone: "light" },
  parameters: { backgrounds: { default: "light" } },
};
