import type { ReactNode } from "react";

export function ChatBubble({ role, children }: { role: "user" | "assistant"; children: ReactNode }) {
  const isUser = role === "user";
  return (
    <div data-testid="chat-turn" data-role={role} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`rounded-xl px-gutter-md py-gutter-sm text-body-md ${isUser ? "max-w-[80%] bg-primary-container text-on-primary-container" : "w-full bg-surface-low text-on-surface"}`}
      >
        {children}
      </div>
    </div>
  );
}
