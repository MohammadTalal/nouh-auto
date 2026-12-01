// Reads the text of the PDF417 barcode on the back of a driver's licence
// (the AAMVA format used across Canada and the United States). Pure functions.
// Only the fields below are taken; everything else in the barcode, such as the
// date of birth, is dropped here and never stored (SPEC 24.2).

export type LicenceFields = {
  firstName: string;
  middleName: string;
  lastName: string;
  addressLine: string;
  city: string;
  province: string;
  postalCode: string;
  licenceNumber: string;
  // ISO date, "2028-04-30", or "" when it could not be read
  licenceExpiry: string;
};

export type LicenceField = keyof LicenceFields;

// a licence is "read" only when all of these came out of the barcode
const NEEDED: LicenceField[] = [
  "firstName",
  "lastName",
  "addressLine",
  "city",
  "province",
  "postalCode",
  "licenceNumber",
  "licenceExpiry",
];

export const UNREADABLE_LICENCE =
  "We could not read this licence. Please upload a clearer photo of the back of the card.";

const PROVINCES: Record<string, string> = {
  AB: "Alberta",
  BC: "British Columbia",
  MB: "Manitoba",
  NB: "New Brunswick",
  NL: "Newfoundland and Labrador",
  NS: "Nova Scotia",
  NT: "Northwest Territories",
  NU: "Nunavut",
  ON: "Ontario",
  PE: "Prince Edward Island",
  QC: "Quebec",
  SK: "Saskatchewan",
  YT: "Yukon",
};

// "ON" to "Ontario"; a code that is not a province or territory stays as it is
export function provinceName(code: string): string {
  const key = code.trim().toUpperCase();
  return PROVINCES[key] ?? code.trim();
}

// The three-letter elements of the barcode, for example DCS to the family name.
// Each sits on its own line. The first one follows a "DL" (or "ID") marker:
// either at the start of its line, or at the end of the header line.
function elements(text: string): Map<string, string> {
  const found = new Map<string, string>();
  for (const line of text.split(/[\n\r\x1e]+/)) {
    let body = line;
    if (/^(DL|ID)D[A-Z]{2}/.test(line)) {
      body = line.slice(2);
    } else if (!/^D[A-Z]{2}/.test(line)) {
      // the header: "@ ANSI 636012080002DL00410288..." then the marker and an element
      // the first marker: the header before it holds only digits after DL
      const marker = /(?:DL|ID)(?=D[A-Z]{2})/.exec(line);
      if (!marker) continue;
      body = line.slice(marker.index + 2);
    }
    const match = /^(D[A-Z]{2})(.*)$/.exec(body);
    if (match && !found.has(match[1])) found.set(match[1], match[2].trim());
  }
  return found;
}

// "MARY-ANNE O'NEIL" to "Mary-Anne O'Neil"
function titleCase(value: string): string {
  return value
    .toLowerCase()
    .replace(
      /(^|[\s\-'.])(\p{L})/gu,
      (_, gap: string, letter: string) => gap + letter.toUpperCase(),
    )
    .replace(/\s+/g, " ")
    .trim();
}

// some cards write "NONE" or "UNAVL" where there is no name
const blankName = (value: string | undefined) =>
  !value || /^(NONE|UNAVL|N\/A)$/i.test(value.trim()) ? "" : value.trim();

function names(data: Map<string, string>) {
  let last = blankName(data.get("DCS"));
  let first = blankName(data.get("DAC"));
  let middle = blankName(data.get("DAD"));

  // given names in one element: "FIRST MIDDLE" or "FIRST,MIDDLE"
  const given = blankName(data.get("DCT"));
  if (!first && given) {
    const [head, ...rest] = given.split(/[\s,]+/).filter(Boolean);
    first = head ?? "";
    if (!middle) middle = rest.join(" ");
  }

  // the whole name in one element: "LAST,FIRST,MIDDLE", or "FIRST MIDDLE LAST"
  const full = blankName(data.get("DAA"));
  if (full && (!last || !first)) {
    const byComma = full.split(",").map((part) => part.trim());
    const parts =
      byComma.length > 1
        ? byComma
        : (() => {
            const words = full.split(/\s+/).filter(Boolean);
            return [words.pop() ?? "", ...words];
          })();
    if (!last) last = parts[0] ?? "";
    if (!first) first = parts[1] ?? "";
    if (!middle) middle = parts.slice(2).join(" ");
  }
  return {
    firstName: titleCase(first),
    middleName: titleCase(middle),
    lastName: titleCase(last),
  };
}

const realDate = (year: number, month: number, day: number) => {
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
    ? `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`
    : "";
};

// Canada writes CCYYMMDD, the United States MMDDCCYY: take the one that is a real date
export function licenceDate(value: string | undefined): string {
  const digits = (value ?? "").replace(/\D/g, "");
  if (digits.length !== 8) return "";
  const part = (from: number, length: number) =>
    Number(digits.slice(from, from + length));
  const century = digits.slice(0, 2);
  if (century === "19" || century === "20") {
    const yearFirst = realDate(part(0, 4), part(4, 2), part(6, 2));
    if (yearFirst) return yearFirst;
  }
  const yearLast = part(4, 4);
  return yearLast >= 1900 && yearLast <= 2099
    ? realDate(yearLast, part(0, 2), part(2, 2))
    : "";
}

// "L8W3N1  " to "L8W 3N1"; a 9-digit zip keeps its first five digits
function postalCode(value: string | undefined): string {
  const compact = (value ?? "").replace(/\s+/g, "").toUpperCase();
  if (/^[A-Z]\d[A-Z]\d[A-Z]\d$/.test(compact)) {
    return `${compact.slice(0, 3)} ${compact.slice(3)}`;
  }
  if (/^\d{9}$/.test(compact)) return compact.slice(0, 5);
  return compact;
}

export type LicenceResult = {
  fields: LicenceFields;
  // the needed fields the barcode did not give; empty means the licence was read
  missing: LicenceField[];
};

export function parseLicence(text: string): LicenceResult {
  const data = elements(text);
  const fields: LicenceFields = {
    ...names(data),
    addressLine: titleCase(data.get("DAG") ?? ""),
    city: titleCase(data.get("DAI") ?? ""),
    province: provinceName(data.get("DAJ") ?? ""),
    postalCode: postalCode(data.get("DAK")),
    licenceNumber: (data.get("DAQ") ?? "").replace(/\s+/g, ""),
    licenceExpiry: licenceDate(data.get("DBA")),
  };
  return { fields, missing: NEEDED.filter((key) => !fields[key]) };
}

// true when the licence's last day has passed; "today" is passed in so this stays pure
export function isExpired(expiry: string, today: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(expiry) && expiry < today;
}
