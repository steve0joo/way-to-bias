import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UNSUPPORTED_IMAGE_MESSAGE, fitWithin, resizeImage } from "./resize";

describe("fitWithin", () => {
  it("shrinks the long edge to 1600", () => {
    expect(fitWithin(3200, 2400, 1600)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(2400, 3200, 1600)).toEqual({ width: 1200, height: 1600 });
  });

  it("keeps size at or under 1600", () => {
    expect(fitWithin(1600, 900, 1600)).toEqual({ width: 1600, height: 900 });
  });
});

describe("resizeImage", () => {
  const drawImage = vi.fn();
  const close = vi.fn();
  const createImageBitmap = vi.fn();
  const toBlob = vi.fn();

  beforeEach(() => {
    createImageBitmap.mockResolvedValue({ width: 800, height: 600, close });
    toBlob.mockImplementation(function (this: HTMLCanvasElement, cb: BlobCallback) {
      cb(new Blob(["jpeg-bytes"], { type: "image/jpeg" }));
    });
    vi.stubGlobal("createImageBitmap", createImageBitmap);
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      drawImage,
    } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(toBlob);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it("always re-encodes to JPEG without data: prefix", async () => {
    const result = await resizeImage(new Blob(["png"], { type: "image/png" }));
    expect(result.mediaType).toBe("image/jpeg");
    expect(result.imageBase64.startsWith("data:")).toBe(false);
    expect(atob(result.imageBase64)).toBe("jpeg-bytes");
    expect(drawImage).toHaveBeenCalledOnce();
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 800, 600);
    expect(toBlob).toHaveBeenCalledWith(expect.any(Function), "image/jpeg", 0.85);
  });

  it("draws a large photo at the fitted size", async () => {
    createImageBitmap.mockResolvedValue({ width: 4000, height: 3000, close });
    await resizeImage(new Blob(["jpg"], { type: "image/jpeg" }));
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 1600, 1200);
  });

  it("passes imageOrientation from-image", async () => {
    const file = new Blob(["jpg"], { type: "image/jpeg" });
    await resizeImage(file);
    expect(createImageBitmap).toHaveBeenCalledWith(file, { imageOrientation: "from-image" });
  });

  it("throws the user message when decoding fails", async () => {
    createImageBitmap.mockRejectedValue(new Error("decode failed"));
    await expect(resizeImage(new Blob(["heic"]))).rejects.toThrow(UNSUPPORTED_IMAGE_MESSAGE);
  });
});
