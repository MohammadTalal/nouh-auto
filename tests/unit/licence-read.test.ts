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
