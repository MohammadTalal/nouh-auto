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

// the picture to read from: a photo, or the camera's video
type Source = ImageBitmap | HTMLVideoElement;

const sizeOf = (source: Source) =>
  source instanceof HTMLVideoElement
    ? { width: source.videoWidth, height: source.videoHeight }
    : { width: source.width, height: source.height };

// The photo, turned the right way up; null when the browser cannot open it.
// Some browsers refuse the orientation option, so it is tried without too.
async function openPhoto(photo: Blob): Promise<ImageBitmap | null> {
  try {
    return await createImageBitmap(photo, { imageOrientation: "from-image" });
  } catch {
    try {
      return await createImageBitmap(photo);
    } catch {
      return null;
    }
  }
}

function copyFor(source: Source, attempt: Attempt): ImageData | null {
  const { width: fullWidth, height: fullHeight } = sizeOf(source);
  if (!fullWidth || !fullHeight) return null;
  const size = attemptSize(fullWidth, fullHeight, attempt);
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
  const width = fullWidth * size.scale;
  const height = fullHeight * size.scale;
  context.drawImage(source, -width / 2, -height / 2, width, height);
  const image = context.getImageData(0, 0, size.outWidth, size.outHeight);
  if (attempt.contrast) stretchContrast(image.data);
  return image;
}

// The phone's own barcode reader, where the browser has one (Chrome on
// Android). It reads licences very well. Not in TypeScript's lists yet.
type Detector = {
  detect: (source: Source) => Promise<Array<{ rawValue: string }>>;
};
type DetectorClass = {
  new (options: { formats: string[] }): Detector;
  getSupportedFormats: () => Promise<string[]>;
};

let nativeDetector: Promise<Detector | null> | null = null;

function phoneReader(): Promise<Detector | null> {
  nativeDetector ??= (async () => {
    const found = (globalThis as { BarcodeDetector?: DetectorClass })
      .BarcodeDetector;
    if (!found) return null;
    try {
      const formats = await found.getSupportedFormats();
      return formats.includes("pdf417")
        ? new found({ formats: ["pdf417"] })
        : null;
    } catch {
      return null;
    }
  })();
  return nativeDetector;
}

let zxingReady = false;

async function zxing() {
  const reader = await import("zxing-wasm/reader");
  if (!zxingReady) {
    reader.prepareZXingModule({
      overrides: {
        locateFile: (path: string, prefix: string) =>
          path.endsWith(".wasm") ? READER_WASM_PATH : prefix + path,
      },
      // the same file is kept between photos
      equalityFn: () => true,
    });
    zxingReady = true;
  }
  return reader.readBarcodes;
}

// the better of two results: the one that gave more fields
const better = (a: LicenceResult | null, b: LicenceResult | null) =>
  !a ? b : !b ? a : b.missing.length < a.missing.length ? b : a;

// Reads one picture, the given ways. A licence with every field ends it early.
async function readSource(
  source: Source,
  attempts: Attempt[],
): Promise<LicenceResult | null> {
  let best: LicenceResult | null = null;
  const detector = await phoneReader();
  if (detector) {
    try {
      for (const found of await detector.detect(source)) {
        best = better(best, parseLicence(found.rawValue));
      }
      if (best?.missing.length === 0) return best;
    } catch {
      // fall back to our own reader
    }
  }
  const readBarcodes = await zxing();
  for (const attempt of attempts) {
    const image = copyFor(source, attempt);
    if (!image) continue;
    const found = await readBarcodes(image, {
      ...LICENCE_READER_OPTIONS,
      binarizer: attempt.binarizer,
    });
    const text = found.find((result) => result.text)?.text;
    if (!text) continue;
    best = better(best, parseLicence(text));
    if (best?.missing.length === 0) return best;
  }
  // a barcode that gave no licence field at all is not a licence
  return best && best.missing.length < NEEDED.length ? best : null;
}

// Reads the licence on a photo, trying it several ways before giving up.
// Nothing is logged here: the barcode holds personal details.
export async function readLicencePhoto(photo: Blob): Promise<LicenceRead> {
  const bitmap = await openPhoto(photo);
  if (!bitmap) return { kind: "cannot-open" };
  try {
    const result = await readSource(bitmap, ATTEMPTS);
    return result ? { kind: "read", ...result } : { kind: "no-barcode" };
  } catch {
    return { kind: "no-barcode" };
  } finally {
    bitmap.close();
  }
}

// One way per camera frame, taken in turn, so each frame stays quick and the
// next frames try the other ways. The card is held close, so no small copy.
export const SCAN_ATTEMPTS: Attempt[] = ATTEMPTS.filter(
  (attempt) => attempt.longSide >= 1600 && Math.abs(attempt.angle) <= 10,
);

// Reads one frame of the camera's video; frame says which way to try.
export async function readLicenceFrame(
  video: HTMLVideoElement,
  frame: number,
): Promise<LicenceResult | null> {
  try {
    return await readSource(video, [
      SCAN_ATTEMPTS[frame % SCAN_ATTEMPTS.length],
    ]);
  } catch {
    return null;
  }
}
