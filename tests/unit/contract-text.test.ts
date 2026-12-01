import { describe, expect, it } from "vitest";
import {
  changedBlocks,
  CONTRACT_BLOCKS,
  contractTextSchema,
  DEFAULT_CONTRACT_TEXT,
  headed,
  resolveContractText,
} from "@/lib/sales/contract-text";

describe("contract text", () => {
  it("has a default for every block, with the sample's spelling fixed", () => {
    const all = CONTRACT_BLOCKS.map(
      (block) => DEFAULT_CONTRACT_TEXT[block.key],
    ).join("\n");
    expect(CONTRACT_BLOCKS.every((b) => DEFAULT_CONTRACT_TEXT[b.key])).toBe(
      true,
    );
    for (const wrong of [
      "UKNOWN",
      "SUBSTANTIALY",
      "ODEMETER",
      "RECEVIE",
      "MAINTED ",
      "GURANTEED",
      "TRANPORTATION",
      "WIYH",
      "HEREBY CONSENT ",
    ]) {
      expect(all).not.toContain(wrong);
    }
    expect(all).toContain("HEREBY CONSENTS TO");
    expect(all).toContain("AGREE WITH THE TERMS");
    expect(contractTextSchema.safeParse(DEFAULT_CONTRACT_TEXT).success).toBe(
      true,
    );
  });

  it("stores only the blocks a dealer changed", () => {
    expect(changedBlocks(DEFAULT_CONTRACT_TEXT)).toBeNull();
    // a browser sends line breaks its own way; that is not a change
    expect(
      changedBlocks({
        ...DEFAULT_CONTRACT_TEXT,
        terms: DEFAULT_CONTRACT_TEXT.terms.replace(/\n/g, "\r\n"),
      }),
    ).toBeNull();
    expect(
      changedBlocks({ ...DEFAULT_CONTRACT_TEXT, consent: "Our own words." }),
    ).toEqual({ consent: "Our own words." });
  });

  it("puts a dealer's blocks over the defaults and ignores anything else", () => {
    const text = resolveContractText({
      consent: "Our own words.",
      asIs: "   ",
      safety: 12,
      other: "x",
    });
    expect(text.consent).toBe("Our own words.");
    expect(text.asIs).toBe(DEFAULT_CONTRACT_TEXT.asIs);
    expect(text.safety).toBe(DEFAULT_CONTRACT_TEXT.safety);
    expect(Object.keys(text)).toHaveLength(CONTRACT_BLOCKS.length);
    expect(resolveContractText(null)).toEqual(DEFAULT_CONTRACT_TEXT);
    expect(resolveContractText("text")).toEqual(DEFAULT_CONTRACT_TEXT);
  });

  it("refuses an empty paragraph", () => {
    expect(
      contractTextSchema.safeParse({ ...DEFAULT_CONTRACT_TEXT, asIs: " " })
        .success,
    ).toBe(false);
  });

  it("splits a heading from its paragraph", () => {
    expect(headed(DEFAULT_CONTRACT_TEXT.safety)).toEqual({
      heading: "SAFETY STANDARDS CERTIFICATE",
      body: "A safety standards certificate is only an indication that the motor vehicle met certain basic standards of vehicle safety on the date of inspection.",
    });
  });
});
