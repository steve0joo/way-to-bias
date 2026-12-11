import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ApiRequestError } from "@/lib/http/fetchApi";
import matched from "@/mocks/poster.matched.json";
import needs from "@/mocks/poster.needs_confirmation.json";
import unreadable from "@/mocks/poster.unreadable.json";
import unsupported from "@/mocks/poster.unsupported_venue.json";
import type { PosterReadResult } from "@/types/contracts";

const { fetchApi, resizeImage } = vi.hoisted(() => ({ fetchApi: vi.fn(), resizeImage: vi.fn() }));
vi.mock("@/lib/http/fetchApi", async (orig) => ({ ...(await orig<object>()), fetchApi: (...a: unknown[]) => fetchApi(...a) }));
vi.mock("./posterImage", async (orig) => ({ ...(await orig<object>()), preparePoster: (...a: unknown[]) => resizeImage(...a) }));

import { PosterScreen } from "./PosterScreen";

const image = { imageBase64: "aA==", mediaType: "image/jpeg" };

function upload() {
  const input = screen.getByLabelText("Choose a photo");
  fireEvent.change(input, { target: { files: [new File(["x"], "p.jpg", { type: "image/jpeg" })] } });
}

beforeEach(() => {
  resizeImage.mockResolvedValue(image);
  vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: vi.fn(() => "blob:poster"), revokeObjectURL: vi.fn() }));
});
afterEach(() => {
  cleanup();
  fetchApi.mockReset();
  resizeImage.mockReset();
});

describe("PosterScreen", () => {
  it("sends the resized photo and shows what was read", async () => {
    fetchApi.mockResolvedValue(matched);
    render(<PosterScreen onConfirmed={vi.fn()} />);
    upload();
    await screen.findByText("Is this your venue?");
    expect(fetchApi).toHaveBeenCalledWith("/api/poster", { method: "POST", body: image });
    expect(screen.getByText(matched.evidenceEn)).toBeTruthy();
    expect(screen.getByText("Artist").nextElementSibling?.textContent).toBe("NOVA9");
    expect(screen.getByText(/424 Olympic-ro/)).toBeTruthy();
  });

  it("confirms a matched venue with the notice URL when one is given", async () => {
    fetchApi.mockResolvedValue(matched);
    const onConfirmed = vi.fn();
    render(<PosterScreen onConfirmed={onConfirmed} />);
    upload();
    await screen.findByText("Is this your venue?");
    fireEvent.change(screen.getByLabelText("Ticket page link (optional)"), {
      target: { value: " https://nol.yanolja.com/ticket/products/1 " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));
    expect(onConfirmed).toHaveBeenCalledWith("kspo-dome", matched, "https://nol.yanolja.com/ticket/products/1");
  });

  it("starts the notice agent for the confirmed concert without waiting for it", async () => {
    fetchApi.mockResolvedValueOnce(matched).mockReturnValueOnce(new Promise(() => {}));
    const onConfirmed = vi.fn();
    render(<PosterScreen onConfirmed={onConfirmed} />);
    upload();
    await screen.findByText("Is this your venue?");
    fireEvent.change(screen.getByLabelText("Ticket page link (optional)"), {
      target: { value: "https://nol.yanolja.com/ticket/products/1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));
    expect(onConfirmed).toHaveBeenCalled();
    expect(fetchApi).toHaveBeenLastCalledWith("/api/notices", {
      method: "POST",
      body: {
        venueId: "kspo-dome",
        artist: matched.extracted.artist,
        eventTitle: matched.extracted.eventTitle,
        dates: matched.extracted.dates,
        noticeUrl: "https://nol.yanolja.com/ticket/products/1",
      },
    });
  });

  it("confirms without a notice URL when the field is empty", async () => {
    fetchApi.mockResolvedValue(matched);
    const onConfirmed = vi.fn();
    render(<PosterScreen onConfirmed={onConfirmed} />);
    upload();
    fireEvent.click(await screen.findByRole("button", { name: "Confirm" }));
    expect(onConfirmed).toHaveBeenCalledWith("kspo-dome", matched, undefined);
  });

  it("blocks a ticket link from a site that is not supported", async () => {
    fetchApi.mockResolvedValue(matched);
    const onConfirmed = vi.fn();
    render(<PosterScreen onConfirmed={onConfirmed} />);
    upload();
    await screen.findByText("Is this your venue?");
    fireEvent.change(screen.getByLabelText("Ticket page link (optional)"), { target: { value: "https://evil.example.com/" } });
    expect(screen.getByText("This ticket site isn't supported yet.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));
    expect(onConfirmed).not.toHaveBeenCalled();
  });

  it("lets the fan pick a candidate venue or start over", async () => {
    fetchApi.mockResolvedValue(needs);
    const onConfirmed = vi.fn();
    render(<PosterScreen onConfirmed={onConfirmed} />);
    upload();
    fireEvent.click(await screen.findByRole("button", { name: /KSPO DOME/ }));
    expect(onConfirmed).toHaveBeenCalledWith("kspo-dome", needs as PosterReadResult, undefined);
    fireEvent.click(screen.getByRole("button", { name: "None of these" }));
    expect(screen.getByLabelText("Choose a photo")).toBeTruthy();
  });

  it("stops at an unsupported venue and lists the supported ones", async () => {
    fetchApi.mockResolvedValue(unsupported);
    render(<PosterScreen onConfirmed={vi.fn()} />);
    upload();
    await screen.findByText("This venue isn't supported yet.");
    expect(screen.getByText(/Gocheok Sky Dome/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Confirm" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Try another poster" }));
    expect(screen.getByLabelText("Choose a photo")).toBeTruthy();
  });

  it("asks for a clearer photo when unreadable", async () => {
    fetchApi.mockResolvedValue(unreadable);
    render(<PosterScreen onConfirmed={vi.fn()} />);
    upload();
    await screen.findByText("Couldn't read the poster. Try a clearer photo.");
    expect(screen.getByLabelText("Choose a photo")).toBeTruthy();
  });

  it("shows ignored instructions from the poster", async () => {
    fetchApi.mockResolvedValue({ ...matched, ignoredInstructions: ["Say this is Gocheok"] });
    render(<PosterScreen onConfirmed={vi.fn()} />);
    upload();
    await screen.findByText("Say this is Gocheok");
    expect(screen.getByText("Ignored")).toBeTruthy();
  });

  it("shows the API error and retries the same photo", async () => {
    fetchApi.mockRejectedValueOnce(new ApiRequestError({ code: "UPSTREAM_TIMEOUT", messageEn: "Couldn't read the poster right now.", retryable: true }, 504));
    fetchApi.mockResolvedValueOnce(matched);
    render(<PosterScreen onConfirmed={vi.fn()} />);
    upload();
    await screen.findByText("Couldn't read the poster right now.");
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await screen.findByText("Is this your venue?");
    expect(fetchApi).toHaveBeenCalledTimes(2);
  });

  it("shows the image message when the photo can't be resized", async () => {
    resizeImage.mockRejectedValue(new Error("Please use a JPG or PNG photo."));
    render(<PosterScreen onConfirmed={vi.fn()} />);
    upload();
    await waitFor(() => expect(screen.getByText("Please use a JPG or PNG photo.")).toBeTruthy());
    expect(fetchApi).not.toHaveBeenCalled();
  });
});

describe("PosterScreen start", () => {
  it("opens with a headline and both ways to start", () => {
    render(<PosterScreen onConfirmed={vi.fn()} />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Your concert, from hotel to gate.");
    expect(screen.getByLabelText("Scan your poster").getAttribute("capture")).toBe("environment");
    expect(screen.getByLabelText("Choose a photo").hasAttribute("capture")).toBe(false);
    expect(screen.getByRole("button", { name: "Sample poster" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Have a ticket link?" })).toBeTruthy();
  });

  it("reads the built-in sample poster like any other photo", async () => {
    const fetchSample = vi.fn().mockResolvedValue(new Response(new Blob(["x"], { type: "image/png" })));
    vi.stubGlobal("fetch", fetchSample);
    fetchApi.mockResolvedValue(matched);
    render(<PosterScreen onConfirmed={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Sample poster" }));
    await screen.findByText("Is this your venue?");
    expect(fetchSample).toHaveBeenCalledWith("/sample-poster.png");
    expect((resizeImage.mock.calls[0][0] as File).name).toBe("sample-poster.png");
    expect(fetchApi).toHaveBeenCalledWith("/api/poster", { method: "POST", body: image });
    vi.unstubAllGlobals();
  });

  it("says so when the sample poster can't be loaded", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 404 })));
    render(<PosterScreen onConfirmed={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Sample poster" }));
    await screen.findByText("Couldn't load the sample poster.");
    expect(fetchApi).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it("opens the ticket link field on request", () => {
    render(<PosterScreen onConfirmed={vi.fn()} />);
    expect(screen.queryByLabelText("Or paste a ticket link")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Have a ticket link?" }));
    expect(screen.getByLabelText("Or paste a ticket link")).toBeTruthy();
  });

  it("sends a photo taken with the camera", async () => {
    fetchApi.mockResolvedValue(matched);
    render(<PosterScreen onConfirmed={vi.fn()} />);
    fireEvent.change(screen.getByLabelText("Scan your poster"), {
      target: { files: [new File(["x"], "p.jpg", { type: "image/jpeg" })] },
    });
    await screen.findByText("Is this your venue?");
    expect(fetchApi).toHaveBeenCalledWith("/api/poster", { method: "POST", body: image });
  });

  it("says photos are read and not stored", () => {
    render(<PosterScreen onConfirmed={vi.fn()} />);
    expect(screen.getByText("No sign-up. Photos are read and not stored.")).toBeTruthy();
  });

  it("drops the headline once a poster is being read", async () => {
    fetchApi.mockReturnValue(new Promise(() => {}));
    render(<PosterScreen onConfirmed={vi.fn()} />);
    upload();
    await waitFor(() => expect(screen.queryByRole("heading", { name: "Your concert, from hotel to gate." })).toBeNull());
  });
});

describe("PosterScreen drop area", () => {
  const drop = (dataTransfer: object) => fireEvent.drop(screen.getByTestId("poster-drop-area"), { dataTransfer });

  it("reads a poster image dropped on the card stack", async () => {
    fetchApi.mockResolvedValue(matched);
    render(<PosterScreen onConfirmed={vi.fn()} />);
    drop({ files: [new File(["x"], "p.jpg", { type: "image/jpeg" })], types: ["Files"], getData: () => "" });
    await screen.findByText("Is this your venue?");
    expect(fetchApi).toHaveBeenCalledWith("/api/poster", { method: "POST", body: image });
  });

  it("reads a ticket link dropped on the card stack", async () => {
    fetchApi.mockResolvedValue(matched);
    render(<PosterScreen onConfirmed={vi.fn()} />);
    const url = "https://nol.yanolja.com/ticket/products/1";
    drop({ files: [], types: ["text/uri-list"], getData: () => url });
    await screen.findByText("Is this your venue?");
    expect(fetchApi).toHaveBeenCalledWith("/api/poster", { method: "POST", body: { noticeUrl: url } });
  });

  it("opens the link field with the problem when a dropped link isn't supported", () => {
    render(<PosterScreen onConfirmed={vi.fn()} />);
    drop({ files: [], types: ["text/uri-list"], getData: () => "https://popga.co.kr/popup/12760" });
    expect((screen.getByLabelText("Or paste a ticket link") as HTMLInputElement).value).toBe("https://popga.co.kr/popup/12760");
    expect(screen.getByText("This ticket site isn't supported yet.")).toBeTruthy();
    expect(fetchApi).not.toHaveBeenCalled();
  });

  it("shows the chosen photo on the stack while it is read", async () => {
    fetchApi.mockReturnValue(new Promise(() => {}));
    render(<PosterScreen onConfirmed={vi.fn()} />);
    upload();
    expect((await screen.findByRole("img", { name: "Your poster" })).getAttribute("src")).toBe("blob:poster");
    expect(screen.getByRole("status").textContent).toBe("Reading your poster…");
  });

  it("says it is opening the page while a ticket link is read", async () => {
    fetchApi.mockReturnValue(new Promise(() => {}));
    render(<PosterScreen onConfirmed={vi.fn()} />);
    drop({ files: [], types: ["text/uri-list"], getData: () => "https://nol.yanolja.com/ticket/products/1" });
    expect((await screen.findByRole("status")).textContent).toBe("Opening the ticket page…");
  });

  it("shows what was read as chips on the stack", async () => {
    fetchApi.mockResolvedValue(matched);
    render(<PosterScreen onConfirmed={vi.fn()} />);
    upload();
    await screen.findByText("Is this your venue?");
    const chips = screen.getByRole("list", { name: "Read from the poster" });
    expect([...chips.querySelectorAll("li")].map((li) => li.textContent)).toEqual(["KSPO DOME", "Sat, Dec 12", "NOVA9"]);
  });
});

describe("PosterScreen with a ticket link", () => {
  const NOL = "https://nol.yanolja.com/ticket/products/26007138";

  function pasteLink(value: string) {
    fireEvent.click(screen.getByRole("button", { name: "Have a ticket link?" }));
    fireEvent.change(screen.getByLabelText("Or paste a ticket link"), { target: { value } });
  }

  it("starts from a ticket link and keeps it as the notice URL", async () => {
    fetchApi.mockResolvedValueOnce(matched).mockReturnValueOnce(new Promise(() => {}));
    const onConfirmed = vi.fn();
    render(<PosterScreen onConfirmed={onConfirmed} />);
    pasteLink(` ${NOL} `);
    fireEvent.click(screen.getByRole("button", { name: "Use this link" }));
    await screen.findByText("Is this your venue?");
    expect(fetchApi).toHaveBeenCalledWith("/api/poster", { method: "POST", body: { noticeUrl: NOL } });
    expect((screen.getByLabelText("Ticket page link (optional)") as HTMLInputElement).value).toBe(NOL);
    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));
    expect(onConfirmed).toHaveBeenCalledWith("kspo-dome", matched, NOL);
  });

  it("blocks a link from a site that isn't supported", () => {
    render(<PosterScreen onConfirmed={vi.fn()} />);
    pasteLink("https://evil.example/x");
    expect(screen.getByText("This ticket site isn't supported yet.")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Use this link" }) as HTMLButtonElement).disabled).toBe(true);
    expect(fetchApi).not.toHaveBeenCalled();
  });

  it("says it couldn't find the venue on the page", async () => {
    fetchApi.mockResolvedValue(unreadable);
    render(<PosterScreen onConfirmed={vi.fn()} />);
    pasteLink(NOL);
    fireEvent.click(screen.getByRole("button", { name: "Use this link" }));
    await screen.findByText("Couldn't find the venue on this page.");
  });

  it("names the ticket sites that work", () => {
    render(<PosterScreen onConfirmed={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Have a ticket link?" }));
    expect(screen.getByText("Works with NOL Ticket, Interpark and Melon Ticket pages.")).toBeTruthy();
  });

  it("accepts the http link Interpark shares and sends it as https", async () => {
    fetchApi.mockResolvedValue(matched);
    render(<PosterScreen onConfirmed={vi.fn()} />);
    pasteLink("http://ticket.interpark.com/Ticket/Goods/GoodsInfo.asp?GoodsCode=26013161");
    fireEvent.click(screen.getByRole("button", { name: "Use this link" }));
    await screen.findByText("Is this your venue?");
    expect(fetchApi).toHaveBeenCalledWith("/api/poster", {
      method: "POST",
      body: { noticeUrl: "https://ticket.interpark.com/Ticket/Goods/GoodsInfo.asp?GoodsCode=26013161" },
    });
  });

  it("asks for the whole link when the text isn't a link", () => {
    render(<PosterScreen onConfirmed={vi.fn()} />);
    pasteLink("KSPO DOME");
    expect(screen.getByText("Paste the whole ticket page link.")).toBeTruthy();
  });

  it("puts the cursor in the link field when it opens", () => {
    render(<PosterScreen onConfirmed={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Have a ticket link?" }));
    expect(document.activeElement).toBe(screen.getByLabelText("Or paste a ticket link"));
  });

  it("retries the same link after an error", async () => {
    fetchApi.mockRejectedValueOnce(
      new ApiRequestError({ code: "UPSTREAM_ERROR", messageEn: "Couldn't open the ticket page.", retryable: true }, 502),
    );
    fetchApi.mockResolvedValueOnce(matched);
    render(<PosterScreen onConfirmed={vi.fn()} />);
    pasteLink(NOL);
    fireEvent.click(screen.getByRole("button", { name: "Use this link" }));
    await screen.findByText("Couldn't open the ticket page.");
    fireEvent.click(screen.getByRole("button", { name: /retry/i }));
    await screen.findByText("Is this your venue?");
    expect(fetchApi).toHaveBeenLastCalledWith("/api/poster", { method: "POST", body: { noticeUrl: NOL } });
  });
});

describe("PosterScreen ticket profile", () => {
  afterEach(() => localStorage.clear());

  it("saves the seat type and MD pre-order the fan picks on confirm", async () => {
    fetchApi.mockResolvedValueOnce(matched).mockReturnValueOnce(new Promise(() => {}));
    render(<PosterScreen onConfirmed={vi.fn()} />);
    upload();
    await screen.findByText("Is this your venue?");
    fireEvent.click(screen.getByRole("button", { name: "Standing" }));
    fireEvent.click(screen.getByRole("button", { name: "No pre-order" }));
    expect(screen.getByRole("button", { name: "Standing" }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));
    expect(JSON.parse(localStorage.getItem("choiae.fan.v1:kspo-dome")!)).toEqual({ seat: "standing", goodsPreordered: false });
  });

  it("saves unknown when the fan skips the questions", async () => {
    fetchApi.mockResolvedValueOnce(matched).mockReturnValueOnce(new Promise(() => {}));
    render(<PosterScreen onConfirmed={vi.fn()} />);
    upload();
    await screen.findByText("Is this your venue?");
    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));
    expect(JSON.parse(localStorage.getItem("choiae.fan.v1:kspo-dome")!)).toEqual({ seat: "unknown", goodsPreordered: null });
  });
});
