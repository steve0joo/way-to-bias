import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { TypingIndicator } from "./TypingIndicator";

const meta = { title: "범위 안 (카탈로그)/TypingIndicator", component: TypingIndicator } satisfies Meta<typeof TypingIndicator>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
