import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ChatBubble, ChatBubbleAside } from "./ChatBubble";
import { QuickReplies } from "./QuickReplies";

const meta = { title: "범위 안 (카탈로그)/ChatBubble", component: ChatBubble } satisfies Meta<typeof ChatBubble>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { role: "assistant", children: "Hello" } };

export const WithQuickReplies: Story = {
  args: { role: "assistant", children: "Is your ticket standing or a reserved seat?" },
  render: (args) => (
    <div className="flex flex-col gap-gutter-sm">
      <ChatBubble {...args} />
      <ChatBubbleAside>
        <QuickReplies options={[{ label: "Standing", onSelect: () => {} }, { label: "Reserved seat", onSelect: () => {} }]} />
      </ChatBubbleAside>
    </div>
  ),
};
