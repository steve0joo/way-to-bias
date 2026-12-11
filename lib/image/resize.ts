import type { ImageInput } from "@/types/contracts";

export const UNSUPPORTED_IMAGE_MESSAGE = "Please use a JPG or PNG photo.";

const JPEG_QUALITY = 0.85;

export function fitWithin(width: number, height: number, maxEdge: number): { width: number; height: number } {
  const scale = Math.min(1, maxEdge / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

async function decode(file: Blob): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error(UNSUPPORTED_IMAGE_MESSAGE);
  }
}

function encodeJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error(UNSUPPORTED_IMAGE_MESSAGE))),
      "image/jpeg",
      JPEG_QUALITY,
    );
  });
}

function readBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      resolve(dataUrl.slice(dataUrl.indexOf(",") + 1));
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export async function resizeImage(file: Blob, maxEdge = 1600): Promise<ImageInput> {
  const bitmap = await decode(file);
  try {
    const size = fitWithin(bitmap.width, bitmap.height, maxEdge);
    const canvas = document.createElement("canvas");
    canvas.width = size.width;
    canvas.height = size.height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error(UNSUPPORTED_IMAGE_MESSAGE);
    context.drawImage(bitmap, 0, 0, size.width, size.height);
    const jpeg = await encodeJpeg(canvas);
    return { imageBase64: await readBase64(jpeg), mediaType: "image/jpeg" };
  } finally {
    bitmap.close();
  }
}
