import type { ReactNode } from "react";

/** 용도: 대화 말풍선. 카탈로그 chat-bubble-user / chat-bubble-assistant. (PRD 범위 밖, 사용자 요청으로 추가) */
export function ChatBubble({ role, children }: { role: "user" | "assistant"; children: ReactNode }) {
  const isUser = role === "user";
  return (
    <div data-role={role} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <p className={`max-w-[80%] rounded-lg px-gutter-lg py-gutter-md text-body-md ${isUser ? "bg-primary-container text-on-primary-container" : "bg-surface-container text-on-surface"}`}>
        {children}
      </p>
    </div>
  );
}
