// Reads the barcode on a licence photo, in the browser. No outside service:
// the reader's .wasm file is served from our own site (SPEC 24.3).
import type { ReaderOptions } from "zxing-wasm/reader";
import { NEEDED, parseLicence, type LicenceResult } from "./aamva";

export const READER_WASM_PATH = "/vendor/zxing_reader.wasm";

export const LICENCE_READER_OPTIONS: ReaderOptions = {
  formats: ["PDF417"],
  tryHarder: true,
  tryRotate: true,
  tryInvert: false,
  tryDownscale: true,
  tryDenoise: true,
  maxNumberOfSymbols: 1,
  // the text as it is, line breaks included
  textMode: "Plain",
};

// what came of a photo
export type LicenceRead =
  // the barcode was read; missing lists the fields it did not give
  | ({ kind: "read" } & LicenceResult)
  // the photo opened, but no licence barcode was found in it
  | { kind: "no-barcode" }
  // the browser could not open the file (for example HEIC outside Safari)
  | { kind: "cannot-open" };

// One way to look at the photo: turned a little, at a size, with a binarizer.
export type Attempt = {
  // degrees to turn the photo, to straighten a card held at a slant
  angle: number;
  // the longest side, in pixels, after scaling (never larger than the photo)
  longSide: number;
  binarizer: "LocalAverage" | "GlobalHistogram";
  // grey and stretched from darkest to lightest, for dull or glary photos
  contrast: boolean;
};

// The reader copes with a card turned up to about 4 degrees; one held by hand
// is often turned more, so the photo is also tried straightened both ways.
const ANGLES = [0, -5, 5, -10, 10, -15, 15];

// Tried in order until one reads. Phone photos are large: a smaller copy
// reads faster and often better. Each try takes a few tens of milliseconds.
export const ATTEMPTS: Attempt[] = [
  ...ANGLES.map((angle) => ({
    angle,
    longSide: 1600,
    binarizer: "LocalAverage" as const,
    contrast: false,
  })),
  ...ANGLES.map((angle) => ({
    angle,
    longSide: 1600,
    binarizer: "GlobalHistogram" as const,
    contrast: true,
  })),
  ...ANGLES.map((angle) => ({
    angle,
    longSide: 2400,
    binarizer: "LocalAverage" as const,
    contrast: true,
  })),
  ...ANGLES.map((angle) => ({
    angle,
    longSide: 1000,
    binarizer: "LocalAverage" as const,
    contrast: true,
  })),
];

// The copy for one attempt: the photo scaled so its longest side is at most
// longSide, then turned, in a frame just big enough to hold it.
export function attemptSize(
  width: number,
  height: number,
  attempt: Attempt,
): { scale: number; outWidth: number; outHeight: number } {
  const scale = Math.min(1, attempt.longSide / Math.max(width, height));
  const turn = (attempt.angle * Math.PI) / 180;
  const cos = Math.abs(Math.cos(turn));
  const sin = Math.abs(Math.sin(turn));
  const w = width * scale;
  const h = height * scale;
  return {
    scale,
    outWidth: Math.max(1, Math.round(w * cos + h * sin)),
    outHeight: Math.max(1, Math.round(w * sin + h * cos)),
  };
}

// Makes RGBA pixels grey and stretches them so the darkest is black and the
// lightest white. A few of the very darkest and lightest are ignored (glare).
export function stretchContrast(data: Uint8ClampedArray): void {
  const count = data.length / 4;
  const histogram = new Uint32Array(256);
  for (let i = 0; i < data.length; i += 4) {
    const grey = Math.round(
      0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2],
    );
    data[i] = grey;
    histogram[grey]++;
  }
  const cut = count * 0.01;
  let low = 0;
  for (let seen = 0; low < 255 && seen + histogram[low] <= cut; low++) {
    seen += histogram[low];
  }
  let high = 255;
  for (let seen = 0; high > 0 && seen + histogram[high] <= cut; high--) {
    seen += histogram[high];
  }
  const range = Math.max(1, high - low);
  for (let i = 0; i < data.length; i += 4) {
    const value = Math.min(255, Math.max(0, ((data[i] - low) * 255) / range));
    data[i] = data[i + 1] = data[i + 2] = value;
  }
}

// the photo, turned the right way up; null when the browser cannot open it
async function openPhoto(photo: Blob): Promise<ImageBitmap | null> {
  try {
    return await createImageBitmap(photo, { imageOrientation: "from-image" });
  } catch {
    return null;
  }
}

function copyFor(bitmap: ImageBitmap, attempt: Attempt): ImageData | null {
  const size = attemptSize(bitmap.width, bitmap.height, attempt);
  const canvas = document.createElement("canvas");
  canvas.width = size.outWidth;
  canvas.height = size.outHeight;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;
  // the corners left by turning are white, like a quiet margin
  context.fillStyle = "white";
  context.fillRect(0, 0, size.outWidth, size.outHeight);
  context.imageSmoothingQuality = "high";
  context.translate(size.outWidth / 2, size.outHeight / 2);
  context.rotate((attempt.angle * Math.PI) / 180);
  const width = bitmap.width * size.scale;
  const height = bitmap.height * size.scale;
  context.drawImage(bitmap, -width / 2, -height / 2, width, height);
  const image = context.getImageData(0, 0, size.outWidth, size.outHeight);
  if (attempt.contrast) stretchContrast(image.data);
  return image;
}

// Reads the licence on a photo, trying it several ways before giving up.
// Nothing is logged here: the barcode holds personal details.
export async function readLicencePhoto(photo: Blob): Promise<LicenceRead> {
  const bitmap = await openPhoto(photo);
  if (!bitmap) return { kind: "cannot-open" };
  try {
    const { prepareZXingModule, readBarcodes } =
      await import("zxing-wasm/reader");
    prepareZXingModule({
      overrides: {
        locateFile: (path: string, prefix: string) =>
          path.endsWith(".wasm") ? READER_WASM_PATH : prefix + path,
      },
      // the same file is kept between photos
      equalityFn: () => true,
    });
    let best: LicenceResult | null = null;
    for (const attempt of ATTEMPTS) {
      const image = copyFor(bitmap, attempt);
      if (!image) continue;
      const found = await readBarcodes(image, {
        ...LICENCE_READER_OPTIONS,
        binarizer: attempt.binarizer,
      });
      const text = found.find((result) => result.text)?.text;
      if (!text) continue;
      const result = parseLicence(text);
      if (result.missing.length === 0) return { kind: "read", ...result };
      // a barcode that is not a licence, or one that left fields out: keep looking
      if (!best || result.missing.length < best.missing.length) best = result;
    }
    return best && best.missing.length < NEEDED.length
      ? { kind: "read", ...best }
      : { kind: "no-barcode" };
  } catch {
    return { kind: "no-barcode" };
  } finally {
    bitmap.close();
  }
}
