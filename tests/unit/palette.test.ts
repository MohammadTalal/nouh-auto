import { describe, expect, it } from "vitest";
import {
  contrast,
  dominantColours,
  ensureContrast,
  hslToHex,
  isDarkColour,
  paletteVars,
  resolvePalette,
  rgbToHsl,
  hexToRgb,
  suggestPalettes,
} from "@/lib/theme/palette";
import { FORM_PARSERS } from "@/lib/validation/forms";
import { themeSchema } from "@/lib/validation/dealer-settings";

// RGBA pixels: each entry is a colour and how many pixels it covers
function pixels(parts: Array<[string, number, number?]>): number[] {
  return parts.flatMap(([hex, count, alpha = 255]) =>
    Array.from({ length: count }, () => [...hexToRgb(hex), alpha]).flat(),
  );
}

const hueOf = (hex: string) => rgbToHsl(hexToRgb(hex))[0];

describe("dominantColours", () => {
  it("finds the logo's colours, most used first, and skips the paper and ink", () => {
    const found = dominantColours(
      pixels([
        ["#ffffff", 500],
        ["#111111", 200],
        ["#c81e1e", 300],
        ["#1d4ed8", 120],
        ["#00ff00", 400, 0], // see-through pixels do not count
      ]),
    );
    expect(found).toHaveLength(2);
    expect(hueOf(found[0])).toBeCloseTo(0, 0);
    expect(hueOf(found[1])).toBeGreaterThan(200);
  });

  it("returns nothing for a black and white logo", () => {
    expect(
      dominantColours(
        pixels([
          ["#ffffff", 50],
          ["#000000", 50],
          ["#777777", 50],
        ]),
      ),
    ).toEqual([]);
  });

  it("treats two shades of one colour as one", () => {
    const found = dominantColours(
      pixels([
        ["#c81e1e", 100],
        ["#e23c3c", 100],
      ]),
    );
    expect(found).toHaveLength(1);
  });
});

describe("suggestPalettes", () => {
  const logos = [
    ["#c81e1e", "#1d4ed8"],
    ["#6d6335"],
    ["#fde047"],
    ["#0f766e", "#f59e0b"],
    ["#f5f5dc"],
  ];

  it("keeps the logo's hue in every palette", () => {
    for (const palette of suggestPalettes(["#1d4ed8"])) {
      const hues = [palette.primary, palette.accent].map(hueOf);
      expect(hues.some((hue) => Math.abs(hue - hueOf("#1d4ed8")) < 12)).toBe(
        true,
      );
    }
  });

  it("gives readable text and visible buttons for any logo", () => {
    for (const logo of logos) {
      const palettes = suggestPalettes(logo);
      expect(palettes.length).toBeGreaterThanOrEqual(4);
      for (const palette of palettes) {
        const label = `${palette.name} for ${logo.join()}`;
        expect(
          contrast(palette.neutral, palette.background),
          label,
        ).toBeGreaterThanOrEqual(7);
        expect(
          contrast(palette.primary, palette.background),
          label,
        ).toBeGreaterThanOrEqual(4.5);
        expect(
          contrast(palette.accent, palette.background),
          label,
        ).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it("offers both light and dark palettes", () => {
    const dark = suggestPalettes(["#c81e1e"]).map((palette) =>
      isDarkColour(palette.background),
    );
    expect(dark).toContain(true);
    expect(dark).toContain(false);
  });

  it("returns nothing without a colour", () => {
    expect(suggestPalettes([])).toEqual([]);
  });
});

describe("ensureContrast", () => {
  it("leaves a good colour alone and fixes a weak one", () => {
    expect(ensureContrast("#1d4ed8", "#ffffff", 4.5)).toBe("#1d4ed8");
    const fixed = ensureContrast("#fde047", "#ffffff", 4.5);
    expect(contrast(fixed, "#ffffff")).toBeGreaterThanOrEqual(4.5);
    expect(hslToHex(rgbToHsl(hexToRgb("#336699")))).toBe("#336699");
  });
});

describe("paletteVars", () => {
  it("leaves the page colours to the style when none are saved", () => {
    const light = paletteVars(themeSchema.parse({ brand: "#D9480F" }));
    expect(light.dark).toBe(false);
    expect(light.vars["--background"]).toBeUndefined();
    expect(light.vars["--site-accent"]).toBe("#D9480F");
    expect(paletteVars(themeSchema.parse({ style: "dark" })).dark).toBe(true);
  });

  it("builds readable page colours from a saved background", () => {
    for (const background of ["#ffffff", "#f4f1e8", "#0b1220", "#101010"]) {
      const theme = themeSchema.parse({ brand: "#D9480F", background });
      const { vars, dark } = paletteVars(theme);
      expect(dark).toBe(isDarkColour(background));
      expect(vars["--background"]).toBe(background);
      expect(
        contrast(vars["--foreground"], vars["--card"]),
      ).toBeGreaterThanOrEqual(7);
      expect(
        contrast(vars["--muted-foreground"], vars["--muted"]),
      ).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("fills in the defaults for a dealer saved before palettes existed", () => {
    expect(resolvePalette({ brand: "#D9480F", style: "dark" })).toEqual({
      primary: "#D9480F",
      secondary: "#0a0a0a",
      accent: "#D9480F",
      background: "#0a0a0a",
      neutral: "#fafafa",
    });
  });
});

describe("branding form with a palette", () => {
  const form = (values: Record<string, string>) => {
    const data = new FormData();
    for (const [key, value] of Object.entries(values)) data.set(key, value);
    return data;
  };
  const base = {
    brand: "#D9480F",
    autoForeground: "on",
    radius: "md",
    font: "sans",
    secondary: "#111827",
    accent: "#f59e0b",
    neutral: "#f8fafc",
    headingFont: "serif",
    heroLayout: "centered",
    cardStyle: "shadow",
  };

  it("saves the five colours and sets the style from the background", () => {
    const parsed = FORM_PARSERS.branding(
      form({ ...base, background: "#0b1220" }),
    );
    expect(parsed).toMatchObject({
      ok: true,
      data: {
        style: "dark",
        secondary: "#111827",
        accent: "#f59e0b",
        background: "#0b1220",
        headingFont: "serif",
        heroLayout: "centered",
        cardStyle: "shadow",
      },
    });
    const light = FORM_PARSERS.branding(
      form({ ...base, background: "#ffffff" }),
    );
    expect(light.ok && light.data.style).toBe("light");
  });

  it("rejects a colour that is not a hex value", () => {
    expect(
      FORM_PARSERS.branding(form({ ...base, background: "blue" })).ok,
    ).toBe(false);
    expect(
      FORM_PARSERS.branding(form({ ...base, heroLayout: "sideways" })).ok,
    ).toBe(false);
  });
});
