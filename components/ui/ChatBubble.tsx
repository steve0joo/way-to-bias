import Image from "next/image";
import type { ReactNode } from "react";
import { Bubble, BubbleContent } from "./Bubble";
import { Message, MessageContent } from "./Message";

const AVATAR_SIZE = "size-7";

export function ChatBubble({ role, children }: { role: "user" | "assistant"; children: ReactNode }) {
  const isUser = role === "user";
  return (
    <Message data-testid="chat-turn" data-role={role} align={isUser ? "end" : "start"}>
      {!isUser && (
        <div data-slot="message-avatar" aria-hidden="true" className={`${AVATAR_SIZE} mb-px shrink-0 self-end overflow-hidden rounded-full border border-outline-variant bg-surface-low`}>
          <Image src="/logo.webp" alt="" width={28} height={28} draggable={false} className="size-full object-cover" />
        </div>
      )}
      <MessageContent>
        <Bubble variant={isUser ? "default" : "muted"}>
          <BubbleContent className={isUser ? "" : "w-full"}>{children}</BubbleContent>
        </Bubble>
      </MessageContent>
    </Message>
  );
}

export function ChatBubbleAside({ children }: { children: ReactNode }) {
  return (
    <div data-slot="chat-bubble-aside" className="flex min-w-0 gap-gutter-sm">
      <span aria-hidden="true" className={`${AVATAR_SIZE} shrink-0`} />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
