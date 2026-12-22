// Finds a VIN in the text of a scanned barcode. Pure, so it can be tested.

// letter values for the check digit (ISO 3779 / 49 CFR 565)
const VALUE: Record<string, number> = {
  A: 1,
  B: 2,
  C: 3,
  D: 4,
  E: 5,
  F: 6,
  G: 7,
  H: 8,
  J: 1,
  K: 2,
  L: 3,
  M: 4,
  N: 5,
  P: 7,
  R: 9,
  S: 2,
  T: 3,
  U: 4,
  V: 5,
  W: 6,
  X: 7,
  Y: 8,
  Z: 9,
};
const WEIGHT = [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2];

// true when the 9th character matches the rest, as on every North American VIN
export function vinCheckDigitOk(vin: string): boolean {
  if (!/^[A-HJ-NPR-Z0-9]{17}$/.test(vin)) return false;
  let sum = 0;
  for (let i = 0; i < 17; i++) {
    const char = vin[i];
    sum += (/\d/.test(char) ? Number(char) : VALUE[char]) * WEIGHT[i];
  }
  const check = sum % 11;
  return vin[8] === (check === 10 ? "X" : String(check));
}

// The VIN in a barcode's text, or null. Door and windshield labels often add
// an "I" before it (imported), or put it among other text. A VIN whose check
// digit fails is taken only when it is the whole barcode. Among other text,
// only a 17-character word with a right check digit counts, so a stray code
// cannot fill in a wrong VIN.
export function findVin(text: string): string | null {
  const upper = text.toUpperCase().trim();
  const exact = /^I?([A-HJ-NPR-Z0-9]{17})$/.exec(upper);
  if (exact) return exact[1];
  for (const word of upper.split(/[^A-Z0-9]+/)) {
    const vin = /^I?([A-HJ-NPR-Z0-9]{17})$/.exec(word)?.[1];
    if (vin && vinCheckDigitOk(vin)) return vin;
  }
  return null;
}
