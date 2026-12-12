import { useState } from "react";
import { SendIcon } from "./icons";

function fitToText(box: HTMLTextAreaElement) {
  box.style.height = "auto";
  box.style.height = `${box.scrollHeight}px`;
}

export function ChatComposer({ onSend, placeholder = "Message…" }: { onSend: (text: string) => void; placeholder?: string }) {
  const [text, setText] = useState("");
  function send(box: HTMLTextAreaElement | null) {
    const t = text.trim();
    if (!t) return;
    onSend(t);
    setText("");
    if (box) box.style.height = "auto";
  }
  return (
    <form
      className="flex items-end gap-gutter-sm"
      onSubmit={(e) => {
        e.preventDefault();
        send(e.currentTarget.querySelector("textarea"));
      }}
    >
      <textarea
        aria-label="Message"
        rows={1}
        placeholder={placeholder}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          fitToText(e.target);
        }}
        onKeyDown={(e) => {
          if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
          e.preventDefault();
          send(e.currentTarget);
        }}
        className="block max-h-28 min-h-touch min-w-0 flex-1 resize-none overflow-y-auto rounded-xl border border-outline-variant bg-surface-lowest px-gutter-lg py-gutter-sm text-body-md break-words text-on-surface placeholder:text-on-surface-variant"
      />
      <button
        type="submit"
        aria-label="Send"
        disabled={!text.trim()}
        className="flex size-touch shrink-0 items-center justify-center rounded-full bg-primary text-on-primary transition-[opacity,scale] duration-120 ease-out active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-40"
      >
        <SendIcon />
      </button>
    </form>
  );
}
