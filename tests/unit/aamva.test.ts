import { describe, expect, it } from "vitest";
import {
  isExpired,
  licenceDate,
  parseLicence,
  provinceName,
  UNREADABLE_LICENCE,
} from "@/lib/licence/aamva";

// Every person and number here is made up. Nothing comes from a real licence.
const LF = "\n";
const header = "@" + LF + "\x1e\r" + "ANSI 636012080002DL00410270ZO03110017DL";
const barcode = (lines: string[]) => header + lines.join(LF) + LF + "\r";

const modern = barcode([
  "DCAG",
  "DCBX",
  "DCSSAMPLE",
  "DACJORDAN",
  "DADALEX",
  "DBD20240115",
  "DBB19900101", // a date of birth is in every barcode; it must never come out
  "DBA20290131",
  "DBC1",
  "DAU175 cm",
  "DAG123 EXAMPLE STREET",
  "DAITORONTO",
  "DAJON",
  "DAKA1A1A1    ",
  "DAQS1234-56789-01234",
  "DCGCAN",
]);

describe("parseLicence", () => {
  it("reads the name, address, licence number and expiry", () => {
    const { fields, missing } = parseLicence(modern);
    expect(missing).toEqual([]);
    expect(fields).toEqual({
      firstName: "Jordan",
      middleName: "Alex",
      lastName: "Sample",
      addressLine: "123 Example Street",
      city: "Toronto",
      province: "Ontario",
      postalCode: "A1A 1A1",
      licenceNumber: "S1234-56789-01234",
      licenceExpiry: "2029-01-31",
    });
  });

  it("takes nothing else from the barcode", () => {
    const { fields } = parseLicence(modern);
    expect(Object.keys(fields).sort()).toEqual(
      [
        "addressLine",
        "city",
        "firstName",
        "lastName",
        "licenceExpiry",
        "licenceNumber",
        "middleName",
        "postalCode",
        "province",
      ].sort(),
    );
    expect(JSON.stringify(fields)).not.toContain("1990");
  });

  it("reads given names written in one element (DCT)", () => {
    const { fields, missing } = parseLicence(
      barcode([
        "DCSO'SAMPLE-TEST",
        "DCTMARY-ANNE LEE",
        "DBA01312029",
        "DAG45 TEST AVE",
        "DAIHAMILTON",
        "DAJON",
        "DAKB2B2B2",
        "DAQT000011112222",
      ]),
    );
    expect(missing).toEqual([]);
    expect(fields.firstName).toBe("Mary-Anne");
    expect(fields.middleName).toBe("Lee");
    expect(fields.lastName).toBe("O'Sample-Test");
  });

  it("reads a whole name written in one element (DAA)", () => {
    const withCommas = parseLicence(
      barcode(["DAASAMPLE,JORDAN,ALEX", "DAQX1"]),
    ).fields;
    expect([
      withCommas.firstName,
      withCommas.middleName,
      withCommas.lastName,
    ]).toEqual(["Jordan", "Alex", "Sample"]);

    const withSpaces = parseLicence(barcode(["DAAJORDAN ALEX SAMPLE"])).fields;
    expect([
      withSpaces.firstName,
      withSpaces.middleName,
      withSpaces.lastName,
    ]).toEqual(["Jordan", "Alex", "Sample"]);
  });

  it("prefers the separate name elements and treats NONE as no middle name", () => {
    const { fields } = parseLicence(
      barcode(["DCSSAMPLE", "DACJORDAN", "DADNONE", "DAAOTHER,PERSON,X"]),
    );
    expect(fields.firstName).toBe("Jordan");
    expect(fields.middleName).toBe("");
    expect(fields.lastName).toBe("Sample");
  });

  it("is not confused by a value that looks like a marker", () => {
    // a family name starting with "ID" followed by D and two letters
    const { fields } = parseLicence(barcode(["DCSIDDINGS", "DACSAM"]));
    expect(fields.lastName).toBe("Iddings");
    expect(fields.firstName).toBe("Sam");
  });

  it("reads the first element when it sits on the marker's own line", () => {
    const text = "@\n\x1e\rANSI 636012080002DL00410270\nDLDAQZ9\nDCSSAMPLE\n";
    expect(parseLicence(text).fields.licenceNumber).toBe("Z9");
  });

  it("says which needed fields are missing", () => {
    const { missing } = parseLicence(barcode(["DCSSAMPLE", "DACJORDAN"]));
    expect(missing).toEqual([
      "addressLine",
      "city",
      "province",
      "postalCode",
      "licenceNumber",
      "licenceExpiry",
    ]);
    // text that is not a licence at all
    expect(parseLicence("hello").missing).toHaveLength(8);
    expect(parseLicence("").missing).toHaveLength(8);
    expect(UNREADABLE_LICENCE).toBe(
      "We could not read this licence. Please upload a clearer photo of the back of the card.",
    );
  });
});

describe("licenceDate", () => {
  it("reads both date formats", () => {
    expect(licenceDate("20290131")).toBe("2029-01-31"); // CCYYMMDD
    expect(licenceDate("01312029")).toBe("2029-01-31"); // MMDDCCYY
    expect(licenceDate("12312030")).toBe("2030-12-31");
    expect(licenceDate("20301231")).toBe("2030-12-31");
  });

  it("takes the other format when the first makes no real date", () => {
    // read year-first this is month 20; read year-last it is 20 October 2012?
    // No: 10202012 is 20 October 2012 only as MMDDCCYY
    expect(licenceDate("10202012")).toBe("2012-10-20");
    // 2012 as a year with month 10 and day 20
    expect(licenceDate("20121020")).toBe("2012-10-20");
  });

  it("gives nothing for a value that is not a date", () => {
    for (const bad of [
      "",
      "2029",
      "20291341",
      "02302029",
      "abcdefgh",
      undefined,
    ]) {
      expect(licenceDate(bad)).toBe("");
    }
  });
});

describe("provinceName", () => {
  it("names all thirteen provinces and territories", () => {
    const codes = "AB BC MB NB NL NS NT NU ON PE QC SK YT".split(" ");
    const named = codes.map(provinceName);
    expect(new Set(named).size).toBe(13);
    expect(named.every((name) => name.length > 2)).toBe(true);
    expect(provinceName("on")).toBe("Ontario");
    expect(provinceName(" QC ")).toBe("Quebec");
  });

  it("keeps a code it does not know", () => {
    expect(provinceName("NY")).toBe("NY");
  });
});

describe("isExpired", () => {
  it("is true only after the last day", () => {
    expect(isExpired("2026-11-30", "2026-12-01")).toBe(true);
    expect(isExpired("2026-12-01", "2026-12-01")).toBe(false);
    expect(isExpired("2029-01-31", "2026-12-01")).toBe(false);
    expect(isExpired("", "2026-12-01")).toBe(false);
  });
});
