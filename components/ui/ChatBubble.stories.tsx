import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ChatBubble } from "./ChatBubble";

const meta = { title: "범위 안 (카탈로그)/ChatBubble", component: ChatBubble } satisfies Meta<typeof ChatBubble>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { role: "assistant", children: "Hello" } };
