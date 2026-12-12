import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Badge } from "./Badge";
import { Alert } from "./Alert";
import { Input } from "./Input";
import { Tabs } from "./Tabs";
import { Toggle } from "./Toggle";
import { Skeleton } from "./Skeleton";
import { StepBanner } from "./StepBanner";
import { BottomSheet } from "./BottomSheet";
import { SignComparisonCard } from "./SignComparisonCard";
import { UploadDropzone } from "./UploadDropzone";
import { AppHeader } from "./AppHeader";
import { ChatBubble } from "./ChatBubble";
import { Marker, MarkerContent } from "./Marker";
import { ChoiceItem, ChoiceItemMedia } from "./ChoiceItem";
import { MessageScroller, MessageScrollerButton, MessageScrollerContent, MessageScrollerItem, MessageScrollerProvider, MessageScrollerViewport } from "./MessageScroller";
import { ChatComposer } from "./ChatComposer";
import { QuickReplies } from "./QuickReplies";
import { TypingIndicator } from "./TypingIndicator";
import { Carousel } from "./Carousel";
import { RadioCard } from "./RadioCard";
import { Select } from "./Select";
import { SegmentedProgress } from "./SegmentedProgress";
import { MapToggle } from "./MapToggle";
import { ShareCard } from "./ShareCard";

afterEach(cleanup);

describe("범위 안 부품", () => {
  it("Badge tone", () => {
    render(<Badge tone="warning">Ignored</Badge>);
    expect(screen.getByText("Ignored").getAttribute("data-tone")).toBe("warning");
  });
  it("Alert role", () => {
    render(<Alert title="Location is off">Try Simulated walk</Alert>);
    expect(screen.getByRole("note").textContent).toContain("Location is off");
  });
  it("Input labelled", () => {
    const onChange = vi.fn();
    render(<Input label="Search a place" value="" onChange={onChange} />);
    fireEvent.change(screen.getByLabelText("Search a place"), { target: { value: "x" } });
    expect(onChange).toHaveBeenCalledWith("x");
  });
  it("Tabs select", () => {
    const onChange = vi.fn();
    render(<Tabs value="a" onChange={onChange} items={[{ id: "a", label: "A" }, { id: "b", label: "B" }]} />);
    expect(screen.getByRole("tab", { name: "A" }).getAttribute("data-state")).toBe("active");
    fireEvent.mouseDown(screen.getByRole("tab", { name: "B" }), { button: 0, ctrlKey: false });
    expect(onChange).toHaveBeenCalledWith("b");
  });
  it("Toggle switch", () => {
    const onChange = vi.fn();
    render(<Toggle label="Simulated walk" checked={false} onChange={onChange} />);
    fireEvent.click(screen.getByRole("switch", { name: "Simulated walk" }));
    expect(onChange).toHaveBeenCalledWith(true);
  });
  it("Skeleton busy", () => {
    render(<Skeleton lines={2} />);
    expect(screen.getByRole("status").getAttribute("aria-busy")).toBe("true");
  });
  it("StepBanner shows progress", () => {
    render(<StepBanner current={5} total={10} title="Board" lineColor="#996CAC" />);
    expect(screen.getByText("Step 5 of 10")).toBeTruthy();
  });
  it("BottomSheet open/close", () => {
    const onClose = vi.fn();
    const { rerender } = render(<BottomSheet open={false} onClose={onClose} title="Check a sign">x</BottomSheet>);
    expect(screen.queryByRole("dialog")).toBeNull();
    rerender(<BottomSheet open onClose={onClose} title="Check a sign">x</BottomSheet>);
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalled();
  });
  it("SignComparisonCard Detected vs Look For", () => {
    render(<SignComparisonCard detected="방화" lookFor="마천" />);
    expect(screen.getByText("Detected sign")).toBeTruthy();
    expect(screen.getByText("Look for")).toBeTruthy();
  });
  it("UploadDropzone emits file", () => {
    const onFile = vi.fn();
    render(<UploadDropzone label="Take or choose a photo" onFile={onFile} />);
    const file = new File(["x"], "a.png", { type: "image/png" });
    fireEvent.change(screen.getByLabelText("Take or choose a photo"), { target: { files: [file] } });
    expect(onFile).toHaveBeenCalledWith(file);
  });
  it("UploadDropzone lets a phone pick a saved photo, not only open the camera", () => {
    render(<UploadDropzone label="Take or choose a photo" onFile={() => {}} />);
    expect(screen.getByLabelText("Take or choose a photo").hasAttribute("capture")).toBe(false);
  });
  it("AppHeader", () => {
    render(<AppHeader title="Way to My Bias" subtitle="Transit Guide" />);
    expect(screen.getByRole("banner").textContent).toContain("Transit Guide");
  });
  it("AppHeader shows the logo as a home link named by the title", () => {
    render(<AppHeader title="Way to My Bias" />);
    const home = screen.getByRole("link", { name: "Way to My Bias" });
    expect(home.getAttribute("href")).toBe("/");
    const logo = home.querySelector("img");
    expect(logo?.getAttribute("alt")).toBe("");
    expect(logo?.getAttribute("draggable")).toBe("false");
  });
});

describe("범위 밖 부품 (사용자 요청)", () => {
  it("ChatBubble lays out a guide message with an avatar and a fan message without one", () => {
    render(
      <>
        <ChatBubble role="assistant">hello</ChatBubble>
        <ChatBubble role="user">hi</ChatBubble>
      </>,
    );
    const [guide, fan] = screen.getAllByTestId("chat-turn");
    expect(guide.getAttribute("data-role")).toBe("assistant");
    expect(guide.getAttribute("data-align")).toBe("start");
    expect(guide.querySelector("[data-slot=message-avatar]")).toBeTruthy();
    expect(guide.querySelector("[data-slot=bubble]")?.getAttribute("data-variant")).toBe("muted");
    expect(fan.getAttribute("data-align")).toBe("end");
    expect(fan.querySelector("[data-slot=message-avatar]")).toBeNull();
    expect(fan.querySelector("[data-slot=bubble]")?.getAttribute("data-variant")).toBe("default");
  });
  it("ChatBubble holds block content such as evidence cards", () => {
    render(<ChatBubble role="assistant"><div>evidence card</div></ChatBubble>);
    expect(screen.getByText("evidence card").parentElement?.getAttribute("data-slot")).toBe("bubble-content");
  });
  it("Item tells a chosen row from the others", () => {
    render(
      <>
        <ChoiceItem><ChoiceItemMedia>1</ChoiceItemMedia></ChoiceItem>
        <ChoiceItem selected><ChoiceItemMedia>2</ChoiceItemMedia></ChoiceItem>
      </>,
    );
    const [idle, chosen] = screen.getAllByText(/^[12]$/).map((n) => n.closest("[data-slot=item]") as HTMLElement);
    expect(idle.getAttribute("data-state")).toBe("idle");
    expect(chosen.getAttribute("data-state")).toBe("selected");
    expect(chosen.className).toContain("border-primary");
    expect(idle.className).not.toContain("border-primary");
  });
  it("Marker draws a labelled separator", () => {
    render(
      <Marker variant="separator">
        <MarkerContent>Arrived</MarkerContent>
      </Marker>,
    );
    const marker = screen.getByText("Arrived").closest("[data-slot=marker]");
    expect(marker?.getAttribute("data-variant")).toBe("separator");
  });
  it("MessageScroller gives the thread its own scrolling region and an end button", () => {
    render(
      <MessageScrollerProvider>
        <MessageScroller>
          <MessageScrollerViewport>
            <MessageScrollerContent aria-label="Chat">
              <MessageScrollerItem>row</MessageScrollerItem>
            </MessageScrollerContent>
          </MessageScrollerViewport>
          <MessageScrollerButton />
        </MessageScroller>
      </MessageScrollerProvider>,
    );
    expect(screen.getByRole("region", { name: "Messages" }).contains(screen.getByRole("log", { name: "Chat" }))).toBe(true);
    expect(screen.getByText("row")).toBeTruthy();
  });
  it("ChatComposer can hint what to type", () => {
    render(<ChatComposer onSend={vi.fn()} placeholder="Ask about MD…" />);
    expect(screen.getByLabelText("Message").getAttribute("placeholder")).toBe("Ask about MD…");
  });
  it("QuickReplies calls the chosen option", () => {
    const onYes = vi.fn();
    render(<QuickReplies options={[{ label: "Yes", onSelect: onYes }, { label: "No", onSelect: vi.fn() }]} />);
    expect(screen.getByRole("group", { name: "Quick replies" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Yes" }));
    expect(onYes).toHaveBeenCalled();
  });
  it("QuickReplies wrap so every option stays on screen", () => {
    render(<QuickReplies options={[{ label: "Yes", onSelect: vi.fn() }]} />);
    expect(screen.getByRole("group", { name: "Quick replies" }).className).toContain("flex-wrap");
  });
  it("TypingIndicator is announced", () => {
    render(<TypingIndicator />);
    expect(screen.getByRole("status", { name: "Typing" })).toBeTruthy();
  });
  it("ChatComposer submits", () => {
    const onSend = vi.fn();
    render(<ChatComposer onSend={onSend} />);
    fireEvent.change(screen.getByLabelText("Message"), { target: { value: "hello" } });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(onSend).toHaveBeenCalledWith("hello");
  });
  it("Carousel renders items", () => {
    render(<Carousel items={[<span key="1">one</span>, <span key="2">two</span>]} />);
    expect(screen.getByText("two")).toBeTruthy();
  });
  it("RadioCard select", () => {
    const onChange = vi.fn();
    render(<RadioCard name="s" value="a" options={[{ value: "a", label: "A" }, { value: "b", label: "B" }]} onChange={onChange} />);
    fireEvent.click(screen.getByRole("radio", { name: "B" }));
    expect(onChange).toHaveBeenCalledWith("b");
  });
  it("Select native", () => {
    const onChange = vi.fn();
    render(<Select label="Language" value="en" options={[{ value: "en", label: "English" }, { value: "ko", label: "한국어" }]} onChange={onChange} />);
    fireEvent.change(screen.getByLabelText("Language"), { target: { value: "ko" } });
    expect(onChange).toHaveBeenCalledWith("ko");
  });
  it("SegmentedProgress", () => {
    render(<SegmentedProgress segments={[{ label: "Walk", weight: 1 }, { label: "Subway", weight: 3 }]} />);
    expect(screen.getByRole("img", { name: /Walk 25%, Subway 75%/ })).toBeTruthy();
  });
  it("MapToggle", () => {
    const onChange = vi.fn();
    render(<MapToggle label="3D Map" checked={false} onChange={onChange} />);
    fireEvent.click(screen.getByRole("switch", { name: "3D Map" }));
    expect(onChange).toHaveBeenCalledWith(true);
  });
  it("ShareCard link", () => {
    render(<ShareCard title="Share route" href="https://example.com/r" />);
    expect(screen.getByRole("link", { name: /Share route/ }).getAttribute("href")).toBe("https://example.com/r");
  });
});
