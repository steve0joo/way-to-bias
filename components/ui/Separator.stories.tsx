import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Separator } from "./Separator";

const meta = { title: "범위 안 (카탈로그)/Separator", component: Separator } satisfies Meta<typeof Separator>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
