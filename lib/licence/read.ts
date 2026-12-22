// Reads the barcode on a licence photo or the live camera, in the browser.
import type { ReaderOptions } from "zxing-wasm/reader";
import {
  openPhoto,
  phoneTexts,
  readerTexts,
  type Attempt,
  type Source,
} from "@/lib/barcode/read";
import { NEEDED, parseLicence, type LicenceResult } from "./aamva";

export {
  attemptSize,
  READER_WASM_PATH,
  stretchContrast,
  type Attempt,
} from "@/lib/barcode/read";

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

// the better of two results: the one that gave more fields
const better = (a: LicenceResult | null, b: LicenceResult | null) =>
  !a ? b : !b ? a : b.missing.length < a.missing.length ? b : a;

// Reads one picture, the given ways. A licence with every field ends it early.
async function readSource(
  source: Source,
  attempts: Attempt[],
): Promise<LicenceResult | null> {
  let best: LicenceResult | null = null;
  for (const text of await phoneTexts(source, ["pdf417"])) {
    best = better(best, parseLicence(text));
  }
  if (best?.missing.length === 0) return best;
  for (const attempt of attempts) {
    for (const text of await readerTexts(
      source,
      attempt,
      LICENCE_READER_OPTIONS,
    )) {
      best = better(best, parseLicence(text));
    }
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
