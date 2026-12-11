import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Button } from "./Button";

const meta = { title: "공용 (PRD)/Button", component: Button } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { children: "Next" } };
export const Soft: Story = {
  args: { children: "Sample poster", variant: "soft" },
  parameters: { backgrounds: { default: "light" } },
};
