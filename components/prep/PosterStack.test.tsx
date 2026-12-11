import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { PosterStack } from "./PosterStack";

afterEach(cleanup);

function dataTransfer({ files = [] as File[], text = "" } = {}) {
  return {
    files,
    types: [...(files.length ? ["Files"] : []), ...(text ? ["text/uri-list", "text/plain"] : [])],
    getData: (type: string) => (type === "text/uri-list" || type === "text/plain" ? text : ""),
  };
}

const area = () => screen.getByTestId("poster-drop-area");

describe("PosterStack", () => {
  it("reads an image dropped on the stack", () => {
    const onFile = vi.fn();
    render(<PosterStack chips={[]} onFile={onFile} onLink={vi.fn()} />);
    const file = new File(["x"], "poster.jpg", { type: "image/jpeg" });
    fireEvent.drop(area(), { dataTransfer: dataTransfer({ files: [file] }) });
    expect(onFile).toHaveBeenCalledWith(file);
  });

  it("reads a link dropped on the stack", () => {
    const onLink = vi.fn();
    render(<PosterStack chips={[]} onFile={vi.fn()} onLink={onLink} />);
    fireEvent.drop(area(), { dataTransfer: dataTransfer({ text: "https://nol.yanolja.com/ticket/products/1" }) });
    expect(onLink).toHaveBeenCalledWith("https://nol.yanolja.com/ticket/products/1");
  });

  it("shows where to drop while something is dragged over it", () => {
    render(<PosterStack chips={[]} onFile={vi.fn()} onLink={vi.fn()} />);
    fireEvent.dragEnter(area(), { dataTransfer: dataTransfer({ files: [new File(["x"], "p.png", { type: "image/png" })] }) });
    expect(area().getAttribute("data-dragging")).toBe("true");
    expect(screen.getByText("Drop to read your poster")).toBeTruthy();
    fireEvent.dragLeave(area(), { relatedTarget: document.body });
    expect(area().getAttribute("data-dragging")).toBe("false");
  });

  it("opens the photo picker from the stack too", () => {
    const onFile = vi.fn();
    render(<PosterStack chips={[]} onFile={onFile} onLink={vi.fn()} />);
    const input = screen.getByLabelText("Drop a poster here or pick a photo");
    expect(input.getAttribute("accept")).toBe("image/jpeg,image/png");
    const file = new File(["x"], "p.png", { type: "image/png" });
    fireEvent.change(input, { target: { files: [file] } });
    expect(onFile).toHaveBeenCalledWith(file);
  });

  it("shows the poster being read and ignores drops meanwhile", () => {
    const onFile = vi.fn();
    render(<PosterStack chips={[]} previewSrc="blob:poster" status="Reading your poster…" onFile={onFile} onLink={vi.fn()} />);
    expect(screen.getByRole("img", { name: "Your poster" }).getAttribute("src")).toBe("blob:poster");
    expect(screen.getByRole("status").textContent).toBe("Reading your poster…");
    expect(screen.queryByLabelText("Drop a poster here or pick a photo")).toBeNull();
    fireEvent.drop(area(), { dataTransfer: dataTransfer({ files: [new File(["x"], "p.png", { type: "image/png" })] }) });
    expect(onFile).not.toHaveBeenCalled();
  });

  it("shows no list without chips and asks for a poster on the empty card", () => {
    render(<PosterStack chips={[]} onFile={vi.fn()} onLink={vi.fn()} />);
    expect(screen.queryByRole("list")).toBeNull();
    expect(screen.getByText("Add your poster")).toBeTruthy();
    expect(screen.getByText("Tap to pick a photo, or drop one here")).toBeTruthy();
  });

  it("hides the empty-card prompt once a preview is shown", () => {
    render(<PosterStack chips={[]} previewSrc="blob:poster" onFile={vi.fn()} onLink={vi.fn()} />);
    expect(screen.queryByText("Add your poster")).toBeNull();
  });

  it("puts the chips beside the stack", () => {
    render(<PosterStack chips={["KSPO DOME", "Sat, Dec 12"]} chipsLabel="Read from the poster" onFile={vi.fn()} onLink={vi.fn()} />);
    expect(screen.getByText("KSPO DOME")).toBeTruthy();
    expect(screen.getByText("Sat, Dec 12")).toBeTruthy();
  });
});
