// Reads the barcode on a licence photo, in the browser. No outside service:
// the reader's .wasm file is served from our own site (SPEC 24.3).
import type { ReaderOptions } from "zxing-wasm/reader";
import { parseLicence, type LicenceFields } from "./aamva";

export const READER_WASM_PATH = "/vendor/zxing_reader.wasm";

export const LICENCE_READER_OPTIONS: ReaderOptions = {
  formats: ["PDF417"],
  tryHarder: true,
  tryRotate: true,
  tryInvert: false,
  tryDownscale: true,
  maxNumberOfSymbols: 1,
  // the text as it is, line breaks included
  textMode: "Plain",
};

// the photo's pixels at full size; null when the browser cannot open the file
async function pixels(photo: Blob): Promise<ImageData | null> {
  try {
    const bitmap = await createImageBitmap(photo);
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext("2d");
    if (!context) return null;
    context.drawImage(bitmap, 0, 0);
    bitmap.close();
    return context.getImageData(0, 0, canvas.width, canvas.height);
  } catch {
    return null;
  }
}

// The licence's fields, or null when the barcode could not be read.
// Nothing is logged here: the barcode holds personal details.
export async function readLicencePhoto(
  photo: Blob,
): Promise<LicenceFields | null> {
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
    const image = (await pixels(photo)) ?? photo;
    const [found] = await readBarcodes(image, { ...LICENCE_READER_OPTIONS });
    if (!found?.text) return null;
    const { fields, missing } = parseLicence(found.text);
    return missing.length === 0 ? fields : null;
  } catch {
    return null;
  }
}
