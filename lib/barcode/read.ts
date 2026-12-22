// Reads barcodes from a photo or the camera's video, in the browser. No
// outside service: the reader's .wasm file is served from our own site
// (SPEC 24.3). Used for licences and VINs.
import type { ReaderOptions } from "zxing-wasm/reader";

export const READER_WASM_PATH = "/vendor/zxing_reader.wasm";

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
export type Source = ImageBitmap | HTMLVideoElement;

const sizeOf = (source: Source) =>
  source instanceof HTMLVideoElement
    ? { width: source.videoWidth, height: source.videoHeight }
    : { width: source.width, height: source.height };

// The photo, turned the right way up; null when the browser cannot open it.
// Some browsers refuse the orientation option, so it is tried without too.
export async function openPhoto(photo: Blob): Promise<ImageBitmap | null> {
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

export function copyFor(source: Source, attempt: Attempt): ImageData | null {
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
// Android). It reads very well. Not in TypeScript's lists yet.
type Detector = {
  detect: (source: Source) => Promise<Array<{ rawValue: string }>>;
};
type DetectorClass = {
  new (options: { formats: string[] }): Detector;
  getSupportedFormats: () => Promise<string[]>;
};

// one detector per set of formats, made once
const detectors = new Map<string, Promise<Detector | null>>();

function phoneReader(formats: string[]): Promise<Detector | null> {
  const key = formats.join(",");
  let detector = detectors.get(key);
  if (!detector) {
    detector = (async () => {
      const found = (globalThis as { BarcodeDetector?: DetectorClass })
        .BarcodeDetector;
      if (!found) return null;
      try {
        const supported = await found.getSupportedFormats();
        const usable = formats.filter((format) => supported.includes(format));
        return usable.length > 0 ? new found({ formats: usable }) : null;
      } catch {
        return null;
      }
    })();
    detectors.set(key, detector);
  }
  return detector;
}

// The texts the phone's own reader finds; none where it has no reader.
// formats use its names, such as "pdf417" or "code_39".
export async function phoneTexts(
  source: Source,
  formats: string[],
): Promise<string[]> {
  const detector = await phoneReader(formats);
  if (!detector) return [];
  try {
    return (await detector.detect(source))
      .map((found) => found.rawValue)
      .filter(Boolean);
  } catch {
    return [];
  }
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

// The texts our own reader finds in one copy of the picture.
export async function readerTexts(
  source: Source,
  attempt: Attempt,
  options: ReaderOptions,
): Promise<string[]> {
  const image = copyFor(source, attempt);
  if (!image) return [];
  const readBarcodes = await zxing();
  const found = await readBarcodes(image, {
    ...options,
    binarizer: attempt.binarizer,
  });
  return found.map((result) => result.text).filter(Boolean);
}
