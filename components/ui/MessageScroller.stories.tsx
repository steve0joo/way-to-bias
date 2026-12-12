import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ChatBubble } from "./ChatBubble";
import { MessageScroller, MessageScrollerButton, MessageScrollerContent, MessageScrollerItem, MessageScrollerProvider, MessageScrollerViewport } from "./MessageScroller";

const meta = { title: "범위 안 (카탈로그)/MessageScroller", component: MessageScroller } satisfies Meta<typeof MessageScroller>;
export default meta;
type Story = StoryObj<typeof meta>;

const rows = Array.from({ length: 12 }, (_, i) => i);

export const Thread: Story = {
  render: () => (
    <div className="h-dvh">
      <MessageScrollerProvider autoScroll defaultScrollPosition="end">
        <MessageScroller>
          <MessageScrollerViewport>
            <MessageScrollerContent aria-label="Chat" className="gap-gutter-sm p-page-margin">
              {rows.map((i) => (
                <MessageScrollerItem key={i}>
                  <ChatBubble role={i % 2 ? "user" : "assistant"}>{i % 2 ? "Is there a locker?" : "Lockers are next to Gate 3."}</ChatBubble>
                </MessageScrollerItem>
              ))}
            </MessageScrollerContent>
          </MessageScrollerViewport>
          <MessageScrollerButton />
        </MessageScroller>
      </MessageScrollerProvider>
    </div>
  ),
};
