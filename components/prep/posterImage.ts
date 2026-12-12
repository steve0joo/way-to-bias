import { resizeImage, UNSUPPORTED_IMAGE_MESSAGE } from "@/lib/image/resize";
import type { ImageInput } from "@/types/contracts";

export const TALL_RATIO = 2;
export const CROP_RATIO = 1.5;

export type CropBox = { sx: number; sy: number; sw: number; sh: number };

export function topCropBox(width: number, height: number): CropBox | null {
  if (height <= width * TALL_RATIO) return null;
  return { sx: 0, sy: 0, sw: width, sh: Math.round(width * CROP_RATIO) };
}

export type PosterFocusClass = "object-top" | "object-center";

export function posterFocusClass(width: number, height: number): PosterFocusClass {
  return topCropBox(width, height) ? "object-top" : "object-center";
}

async function cropTop(file: Blob): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error(UNSUPPORTED_IMAGE_MESSAGE);
  }
  try {
    const box = topCropBox(bitmap.width, bitmap.height);
    if (!box) return file;
    const canvas = document.createElement("canvas");
    canvas.width = box.sw;
    canvas.height = box.sh;
    const context = canvas.getContext("2d");
    if (!context) throw new Error(UNSUPPORTED_IMAGE_MESSAGE);
    context.drawImage(bitmap, box.sx, box.sy, box.sw, box.sh, 0, 0, box.sw, box.sh);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error(UNSUPPORTED_IMAGE_MESSAGE))), "image/png"),
    );
  } finally {
    bitmap.close();
  }
}

export async function preparePoster(file: Blob): Promise<ImageInput> {
  return resizeImage(await cropTop(file));
}
