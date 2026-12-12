import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { ChatBubble, ChatBubbleAside } from "./ChatBubble";

afterEach(cleanup);

describe("ChatBubble", () => {
  it("shows the mascot logo as the guide's avatar, hidden from screen readers", () => {
    render(<ChatBubble role="assistant">hello</ChatBubble>);
    const avatar = screen.getByTestId("chat-turn").querySelector("[data-slot=message-avatar]") as HTMLElement;
    expect(avatar.getAttribute("aria-hidden")).toBe("true");
    const logo = avatar.querySelector("img") as HTMLImageElement;
    expect(logo.getAttribute("src")).toContain("logo.webp");
    expect(logo.getAttribute("alt")).toBe("");
    expect(avatar.querySelector("svg")).toBeNull();
  });

  it("lets the guide's bubble fill the row beside a small bordered avatar", () => {
    render(<ChatBubble role="assistant">a long answer</ChatBubble>);
    const turn = screen.getByTestId("chat-turn");
    const bubble = turn.querySelector("[data-slot=bubble]") as HTMLElement;
    const content = turn.querySelector("[data-slot=bubble-content]") as HTMLElement;
    expect(bubble.className.split(" ")).toContain("w-full");
    expect(content.className.split(" ")).toEqual(expect.arrayContaining(["w-full", "rounded-lg", "px-gutter-lg", "py-gutter-md"]));
    const avatar = turn.querySelector("[data-slot=message-avatar]") as HTMLElement;
    expect(avatar.className.split(" ")).toEqual(expect.arrayContaining(["size-7", "border", "border-outline-variant"]));
  });

  it("gives the fan's message no avatar", () => {
    render(<ChatBubble role="user">hi</ChatBubble>);
    expect(screen.getByTestId("chat-turn").querySelector("[data-slot=message-avatar]")).toBeNull();
  });

  it("starts what sits beside the guide's messages where the bubble starts, behind a gap the avatar's size", () => {
    render(
      <>
        <ChatBubble role="assistant">question</ChatBubble>
        <ChatBubbleAside>
          <button type="button">Standing</button>
        </ChatBubbleAside>
      </>,
    );
    const avatar = screen.getByTestId("chat-turn").querySelector("[data-slot=message-avatar]") as HTMLElement;
    const aside = screen.getByRole("button", { name: "Standing" }).closest("[data-slot=chat-bubble-aside]") as HTMLElement;
    const spacer = aside.firstElementChild as HTMLElement;
    expect(spacer.getAttribute("aria-hidden")).toBe("true");
    const sizeOf = (el: HTMLElement) => el.className.split(" ").find((cls) => cls.startsWith("size-"));
    expect(sizeOf(spacer)).toBe(sizeOf(avatar));
    expect(aside.className).toContain("gap-gutter-sm");
  });
});
