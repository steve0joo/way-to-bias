import { useState } from "react";

/** 용도: 하단 메시지 입력 바. 카탈로그 chat-composer. (PRD 범위 밖, 사용자 요청으로 추가) */
export function ChatComposer({ onSend }: { onSend: (text: string) => void }) {
  const [text, setText] = useState("");
  return (
    <form
      className="flex gap-gutter-sm bg-surface-low p-gutter-md"
      onSubmit={(e) => {
        e.preventDefault();
        const t = text.trim();
        if (!t) return;
        onSend(t);
        setText("");
      }}
    >
      <input
        aria-label="Message"
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="min-h-touch flex-1 rounded-full border border-outline-variant bg-surface-lowest px-gutter-lg text-body-md text-on-surface"
      />
      <button type="submit" className="min-h-touch rounded-full bg-primary px-gutter-lg text-body-md font-semibold text-on-primary">Send</button>
    </form>
  );
}
