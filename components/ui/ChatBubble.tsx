import type { ReactNode } from "react";
import { Bubble, BubbleContent } from "./Bubble";
import { Message, MessageAvatar, MessageContent } from "./Message";

export function ChatBubble({ role, children }: { role: "user" | "assistant"; children: ReactNode }) {
  const isUser = role === "user";
  return (
    <Message data-testid="chat-turn" data-role={role} align={isUser ? "end" : "start"}>
      {!isUser && (
        <MessageAvatar>
          <svg viewBox="0 0 24 24" className="size-gutter-lg" fill="currentColor">
            <path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" />
          </svg>
        </MessageAvatar>
      )}
      <MessageContent>
        <Bubble variant={isUser ? "default" : "muted"}>
          <BubbleContent>{children}</BubbleContent>
        </Bubble>
      </MessageContent>
    </Message>
  );
}
