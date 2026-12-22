// How each colour on the list looks as a swatch in the car form. Kept here,
// not in a component, so components carry no colour values.
import type { COLOURS } from "@/lib/validation/constants";

type Colour = (typeof COLOURS)[number];

// CSS backgrounds; metallic colours get a soft shine
export const SWATCH: Record<Colour, string> = {
  Black: "linear-gradient(135deg, #3a3a3a, #050505)",
  White: "linear-gradient(135deg, #ffffff, #e9e9e9)",
  Silver: "linear-gradient(135deg, #f4f4f4, #a9adb3 55%, #e2e4e7)",
  Grey: "linear-gradient(135deg, #9a9ea4, #5d6168)",
  Blue: "linear-gradient(135deg, #3d7bd9, #173f8a)",
  Red: "linear-gradient(135deg, #e0362c, #9c1410)",
  Burgundy: "linear-gradient(135deg, #8a2236, #4d0d1a)",
  Green: "linear-gradient(135deg, #3f8f4a, #1d4d24)",
  Teal: "linear-gradient(135deg, #2f9c9a, #135c5b)",
  Brown: "linear-gradient(135deg, #8a5a33, #4a2c14)",
  Tan: "linear-gradient(135deg, #d8b98c, #a8834f)",
  Beige: "linear-gradient(135deg, #f1e6cf, #d6c4a0)",
  Orange: "linear-gradient(135deg, #f7892e, #c4500c)",
  Yellow: "linear-gradient(135deg, #ffe14d, #e0b400)",
  Gold: "linear-gradient(135deg, #f3dc8a, #b98d2c 55%, #e8cc74)",
  Purple: "linear-gradient(135deg, #8d55d6, #4a2382)",
  Other: "conic-gradient(#e0362c, #ffe14d, #3f8f4a, #3d7bd9, #8d55d6, #e0362c)",
};

// "Soul Red Crystal" and "Red" to "Soul Red Crystal"; a name that does not
// say the colour gets it after: "Deep Crystal (Blue)"
export function colourText(
  colour: string | null,
  name: string | null,
): string | null {
  const exact = name?.trim();
  if (!exact) return colour;
  if (!colour || colour === "Other") return exact;
  return exact.toLowerCase().includes(colour.toLowerCase())
    ? exact
    : `${exact} (${colour})`;
}
