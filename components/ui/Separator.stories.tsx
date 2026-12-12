import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Separator } from "./Separator";

const meta = { title: "공용 (PRD)/Separator", component: Separator } satisfies Meta<typeof Separator>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Line: Story = { args: {} };
export const WithLabel: Story = { args: { label: "or" } };
