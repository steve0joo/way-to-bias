import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Bubble, BubbleContent } from "./Bubble";
import { Message, MessageAvatar, MessageContent, MessageFooter, MessageHeader } from "./Message";

const meta = { title: "범위 안 (카탈로그)/Message", component: Message } satisfies Meta<typeof Message>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Guide: Story = {
  args: {
    align: "start",
    children: (
      <>
        <MessageAvatar>G</MessageAvatar>
        <MessageContent>
          <MessageHeader>Venue guide</MessageHeader>
          <Bubble variant="muted"><BubbleContent>The MD booth opens at 11:00.</BubbleContent></Bubble>
          <MessageFooter>17:02</MessageFooter>
        </MessageContent>
      </>
    ),
  },
};
export const Fan: Story = {
  args: { align: "end", children: <MessageContent><Bubble><BubbleContent>Is there a locker?</BubbleContent></Bubble></MessageContent> },
};
