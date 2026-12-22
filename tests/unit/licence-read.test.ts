import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  prepareZXingModule,
  readBarcodes,
  writeBarcode,
} from "zxing-wasm/full";
import { parseLicence } from "@/lib/licence/aamva";
import { LICENCE_READER_OPTIONS, READER_WASM_PATH } from "@/lib/licence/read";

const dist = "node_modules/zxing-wasm/dist";

describe("licence barcode reader", () => {
  it("serves the reader's own .wasm file from our site", () => {
    const ours = readFileSync(`public${READER_WASM_PATH}`);
    expect(ours.equals(readFileSync(`${dist}/reader/zxing_reader.wasm`))).toBe(
      true,
    );
  });

  it("reads a made-up licence barcode from a picture", async () => {
    prepareZXingModule({
      overrides: {
        wasmBinary: readFileSync(`${dist}/full/zxing_full.wasm`)
          .buffer as ArrayBuffer,
      },
    });
    // every value is made up
    const text =
      "@\n\x1e\rANSI 636012080002DL00410200DLDCSSAMPLE\nDACJORDAN\nDADALEX\n" +
      "DBA20290131\nDAG123 EXAMPLE STREET\nDAITORONTO\nDAJON\nDAKA1A1A1\n" +
      "DAQS1234-56789-01234\n\r";
    const written = await writeBarcode(text, { format: "PDF417", scale: 3 });
    expect(written.error).toBe("");
    const [found] = await readBarcodes(written.image as Blob, {
      ...LICENCE_READER_OPTIONS,
    });
    const { fields, missing } = parseLicence(found?.text ?? "");
    expect(missing).toEqual([]);
    expect(fields.lastName).toBe("Sample");
    expect(fields.licenceNumber).toBe("S1234-56789-01234");
    expect(fields.licenceExpiry).toBe("2029-01-31");
  });
});

describe("licence photo path", () => {
  it("accepts only this customer's own licence photo", async () => {
    const { isLicencePhotoPath, licencePhotoPath } =
      await import("@/lib/storage/paths");
    const path = licencePhotoPath("dealer-a", "customer-1", "webp");
    expect(isLicencePhotoPath(path, "dealer-a", "customer-1")).toBe(true);
    expect(isLicencePhotoPath(path, "dealer-b", "customer-1")).toBe(false);
    expect(isLicencePhotoPath(path, "dealer-a", "customer-2")).toBe(false);
    expect(
      isLicencePhotoPath(
        "dealer-a/customer-1/licence-x/../../y.webp",
        "dealer-a",
        "customer-1",
      ),
    ).toBe(false);
  });
});

describe("licence photo attempts", () => {
  it("scales a large phone photo down and keeps a small one as it is", async () => {
    const { attemptSize } = await import("@/lib/licence/read");
    const straight = {
      angle: 0,
      longSide: 1600,
      binarizer: "LocalAverage" as const,
      contrast: false,
    };
    expect(attemptSize(4032, 3024, straight)).toEqual({
      scale: 1600 / 4032,
      outWidth: 1600,
      outHeight: 1200,
    });
    expect(attemptSize(800, 600, straight)).toEqual({
      scale: 1,
      outWidth: 800,
      outHeight: 600,
    });
    // turned 90 degrees, the frame swaps its sides
    const turned = attemptSize(800, 600, { ...straight, angle: 90 });
    expect([turned.outWidth, turned.outHeight]).toEqual([600, 800]);
  });

  it("straightens a card held at a slant, both ways", async () => {
    const { ATTEMPTS } = await import("@/lib/licence/read");
    const angles = new Set(ATTEMPTS.map((attempt) => attempt.angle));
    for (const angle of [0, -5, 5, -10, 10])
      expect(angles.has(angle)).toBe(true);
  });

  it("tries several ways, each one different", async () => {
    const { ATTEMPTS } = await import("@/lib/licence/read");
    expect(ATTEMPTS.length).toBeGreaterThanOrEqual(6);
    const keys = ATTEMPTS.map((attempt) => JSON.stringify(attempt));
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("stretches a dull grey photo to black and white", async () => {
    const { stretchContrast } = await import("@/lib/licence/read");
    // half the pixels at grey 100, half at grey 140
    const data = new Uint8ClampedArray(400 * 4);
    for (let i = 0; i < 400; i++) {
      const grey = i < 200 ? 100 : 140;
      data.set([grey, grey, grey, 255], i * 4);
    }
    stretchContrast(data);
    expect([...data.slice(0, 4)]).toEqual([0, 0, 0, 255]);
    expect([...data.slice(399 * 4)]).toEqual([255, 255, 255, 255]);
  });
});

describe("live camera scan", () => {
  it("turns each frame a different way, quickly", async () => {
    const { SCAN_ATTEMPTS } = await import("@/lib/licence/read");
    const angles = new Set(SCAN_ATTEMPTS.map((attempt) => attempt.angle));
    for (const angle of [0, -5, 5, -10, 10])
      expect(angles.has(angle)).toBe(true);
    // no small copies: the card is held close to the camera
    expect(SCAN_ATTEMPTS.every((attempt) => attempt.longSide >= 1600)).toBe(
      true,
    );
  });
});

describe("licence messages", () => {
  it("names the details the barcode left out", async () => {
    const { partlyRead } = await import("@/lib/licence/messages");
    expect(partlyRead(["city"])).toBe(
      "Licence read, but without the city. Please fill it in and check the rest.",
    );
    expect(partlyRead(["addressLine", "city", "postalCode"])).toBe(
      "Licence read, but without the address, city and postal code. Please fill them in and check the rest.",
    );
  });
});
