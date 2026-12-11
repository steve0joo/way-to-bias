import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ChatBubble } from "./ChatBubble";

const meta = { title: "범위 밖 (요청으로 추가)/ChatBubble", component: ChatBubble } satisfies Meta<typeof ChatBubble>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { role: "assistant", children: "Hello" } };
