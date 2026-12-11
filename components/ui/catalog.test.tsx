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
import { PhotoButton } from "./PhotoButton";
import { Button } from "./Button";
import { AppHeader } from "./AppHeader";
import { ChatBubble } from "./ChatBubble";
import { ChatComposer } from "./ChatComposer";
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
    expect(screen.getByRole("tab", { name: "A" }).getAttribute("aria-selected")).toBe("true");
    fireEvent.click(screen.getByRole("tab", { name: "B" }));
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
  it("PhotoButton emits the chosen file", () => {
    const onFile = vi.fn();
    render(<PhotoButton source="library" label="Choose a photo" onFile={onFile} />);
    const file = new File(["x"], "a.png", { type: "image/png" });
    fireEvent.change(screen.getByLabelText("Choose a photo"), { target: { files: [file] } });
    expect(onFile).toHaveBeenCalledWith(file);
  });
  it("PhotoButton with the camera source opens the back camera", () => {
    render(<PhotoButton source="camera" label="Scan your poster" onFile={() => {}} />);
    expect(screen.getByLabelText("Scan your poster").getAttribute("capture")).toBe("environment");
  });
  it("PhotoButton with the library source lets a phone pick a saved photo", () => {
    render(<PhotoButton source="library" label="Choose a photo" onFile={() => {}} />);
    expect(screen.getByLabelText("Choose a photo").hasAttribute("capture")).toBe(false);
  });
  it("PhotoButton takes only JPG and PNG", () => {
    render(<PhotoButton source="camera" label="Scan your poster" onFile={() => {}} />);
    expect(screen.getByLabelText("Scan your poster").getAttribute("accept")).toBe("image/jpeg,image/png");
  });
  it("PhotoButton takes a button variant", () => {
    render(<PhotoButton source="library" variant="soft" label="Choose a photo" onFile={() => {}} />);
    expect(screen.getByText("Choose a photo").closest("label")?.getAttribute("data-variant")).toBe("soft");
  });
  it("Input has a light tone for light screens", () => {
    render(<Input tone="light" label="Ticket link" value="" onChange={() => {}} />);
    expect(screen.getByLabelText("Ticket link").getAttribute("data-tone")).toBe("light");
  });
  it("Button has a soft variant for light screens", () => {
    render(<Button variant="soft">Sample poster</Button>);
    expect(screen.getByRole("button", { name: "Sample poster" }).getAttribute("data-variant")).toBe("soft");
  });
  it("PhotoButton looks like a primary button for the camera and a secondary one for the library", () => {
    render(
      <>
        <PhotoButton source="camera" label="Scan your poster" onFile={() => {}} />
        <PhotoButton source="library" label="Choose a photo" onFile={() => {}} />
      </>,
    );
    expect(screen.getByText("Scan your poster").closest("label")?.getAttribute("data-variant")).toBe("primary");
    expect(screen.getByText("Choose a photo").closest("label")?.getAttribute("data-variant")).toBe("secondary");
  });
  it("AppHeader", () => {
    render(<AppHeader title="Road to Bias" subtitle="Transit Guide" />);
    expect(screen.getByRole("banner").textContent).toContain("Transit Guide");
  });
});

describe("범위 밖 부품 (사용자 요청)", () => {
  it("ChatBubble roles", () => {
    render(<ChatBubble role="user">hi</ChatBubble>);
    expect(screen.getByText("hi").closest("[data-role]")?.getAttribute("data-role")).toBe("user");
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
