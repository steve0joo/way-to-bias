import { useState } from "react";

export function ChatComposer({ onSend, placeholder = "Message…" }: { onSend: (text: string) => void; placeholder?: string }) {
  const [text, setText] = useState("");
  return (
    <form
      className="flex items-center gap-gutter-sm"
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
        placeholder={placeholder}
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="min-h-touch min-w-0 flex-1 rounded-full border border-outline-variant bg-surface-lowest px-gutter-lg text-body-md text-on-surface placeholder:text-on-surface-variant"
      />
      <button type="submit" disabled={!text.trim()} className="min-h-touch shrink-0 px-gutter-sm text-body-sm font-medium text-primary disabled:opacity-40">
        Send
      </button>
    </form>
  );
}
