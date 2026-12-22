// Reads a VIN barcode from the camera's video, in the browser. Door and
// windshield labels use Code 39, Code 128, Data Matrix or QR codes.
import type { ReaderOptions } from "zxing-wasm/reader";
import { phoneTexts, readerTexts, type Attempt } from "@/lib/barcode/read";
import { findVin } from "./find";

const PHONE_FORMATS = ["code_39", "code_128", "data_matrix", "qr_code"];

export const VIN_READER_OPTIONS: ReaderOptions = {
  formats: ["Code39", "Code128", "DataMatrix", "QRCode"],
  tryHarder: true,
  tryRotate: true,
  tryInvert: true,
  tryDownscale: true,
  maxNumberOfSymbols: 4,
  textMode: "Plain",
};

// One way per frame, in turn: thin VIN bars need the full size, and dark
// door jambs need the contrast stretched.
export const VIN_SCAN_ATTEMPTS: Attempt[] = [
  { angle: 0, longSide: 1920, binarizer: "LocalAverage", contrast: false },
  { angle: 0, longSide: 1920, binarizer: "LocalAverage", contrast: true },
  { angle: 0, longSide: 1280, binarizer: "GlobalHistogram", contrast: true },
  { angle: 0, longSide: 1920, binarizer: "GlobalHistogram", contrast: false },
];

// The VIN in one frame of the camera's video, or null.
export async function readVinFrame(
  video: HTMLVideoElement,
  frame: number,
): Promise<string | null> {
  try {
    for (const text of await phoneTexts(video, PHONE_FORMATS)) {
      const vin = findVin(text);
      if (vin) return vin;
    }
    const attempt = VIN_SCAN_ATTEMPTS[frame % VIN_SCAN_ATTEMPTS.length];
    for (const text of await readerTexts(video, attempt, VIN_READER_OPTIONS)) {
      const vin = findVin(text);
      if (vin) return vin;
    }
    return null;
  } catch {
    return null;
  }
}
