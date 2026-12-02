// Colour maths for the site palette: reading a logo's colours, suggesting
// palettes that go with it, and turning a palette into CSS variables.
// Pure functions only, so they run in the browser, on the server and in tests.

export type Palette = {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  neutral: string;
};

// corner sizes for the dealer's "Corners" setting
export const RADIUS_REM = {
  none: "0rem",
  sm: "0.3rem",
  md: "0.625rem",
  lg: "1rem",
} as const;

export type SuggestedPalette = Palette & { name: string; note: string };

type Rgb = [number, number, number];
type Hsl = [hue: number, saturation: number, lightness: number];

const WHITE = "#ffffff";
const clamp = (value: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, value));

export function hexToRgb(hex: string): Rgb {
  return [1, 3, 5].map((start) =>
    parseInt(hex.slice(start, start + 2), 16),
  ) as Rgb;
}

export function rgbToHex([red, green, blue]: Rgb): string {
  return `#${[red, green, blue]
    .map((value) =>
      Math.round(clamp(value, 0, 255))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

export function rgbToHsl([red, green, blue]: Rgb): Hsl {
  const r = red / 255;
  const g = green / 255;
  const b = blue / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lightness = (max + min) / 2;
  if (max === min) return [0, 0, lightness];

  const delta = max - min;
  const saturation =
    lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min);
  const hue =
    max === r
      ? (g - b) / delta + (g < b ? 6 : 0)
      : max === g
        ? (b - r) / delta + 2
        : (r - g) / delta + 4;
  return [hue * 60, saturation, lightness];
}

export function hslToHex([hue, saturation, lightness]: Hsl): string {
  const h = (((hue % 360) + 360) % 360) / 360;
  const s = clamp(saturation);
  const l = clamp(lightness);
  if (s === 0) return rgbToHex([l * 255, l * 255, l * 255]);

  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const channel = (shift: number) => {
    const t = (((h + shift) % 1) + 1) % 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return rgbToHex([
    channel(1 / 3) * 255,
    channel(0) * 255,
    channel(-1 / 3) * 255,
  ]);
}

const hexToHsl = (hex: string) => rgbToHsl(hexToRgb(hex));

// a straight mix of two colours; amount 0 gives the first, 1 the second
export function mix(first: string, second: string, amount: number): string {
  const a = hexToRgb(first);
  const b = hexToRgb(second);
  return rgbToHex([0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * amount) as Rgb);
}

export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((value) => {
    const channel = value / 255;
    return channel <= 0.03928
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// WCAG contrast ratio, from 1 to 21
export function contrast(first: string, second: string): number {
  const [light, dark] = [luminance(first), luminance(second)].sort(
    (a, b) => b - a,
  );
  return (light + 0.05) / (dark + 0.05);
}

// black or white, whichever reads better on the colour
export function readableOn(hex: string): string {
  return contrast(hex, "#000000") >= contrast(hex, WHITE) ? "#000000" : WHITE;
}

// a background is dark when white text reads better on it
export const isDarkColour = (hex: string) => readableOn(hex) === WHITE;

// moves a colour lighter or darker, keeping its hue, until it stands out enough
export function ensureContrast(
  colour: string,
  against: string,
  minimum: number,
): string {
  if (contrast(colour, against) >= minimum) return colour;
  const [hue, saturation, lightness] = hexToHsl(colour);
  const direction = isDarkColour(against) ? 1 : -1;
  for (let step = 1; step <= 40; step++) {
    const next = hslToHex([
      hue,
      saturation,
      lightness + direction * step * 0.025,
    ]);
    if (contrast(next, against) >= minimum) return next;
  }
  return readableOn(against);
}

const hueGap = (a: number, b: number) => {
  const gap = Math.abs(a - b) % 360;
  return gap > 180 ? 360 - gap : gap;
};

// The main colours of an image, most used first. `pixels` is RGBA data from a
// canvas. Clear, white, black and grey pixels are ignored: they are the paper
// and the ink, not the brand.
export function dominantColours(
  pixels: ArrayLike<number>,
  limit = 3,
): string[] {
  const BINS = 36;
  const bins = Array.from({ length: BINS }, () => ({
    weight: 0,
    red: 0,
    green: 0,
    blue: 0,
  }));
  const step = Math.max(1, Math.floor(pixels.length / 4 / 20_000)) * 4;

  for (let index = 0; index + 3 < pixels.length; index += step) {
    if (pixels[index + 3] < 128) continue;
    const rgb: Rgb = [pixels[index], pixels[index + 1], pixels[index + 2]];
    const [hue, saturation, lightness] = rgbToHsl(rgb);
    if (saturation < 0.2 || lightness < 0.1 || lightness > 0.92) continue;

    const weight = saturation * (1 - Math.abs(lightness - 0.5));
    const bin = bins[Math.floor((hue / 360) * BINS) % BINS];
    bin.weight += weight;
    bin.red += rgb[0] * weight;
    bin.green += rgb[1] * weight;
    bin.blue += rgb[2] * weight;
  }

  const total = bins.reduce((sum, bin) => sum + bin.weight, 0);
  if (total === 0) return [];

  const picked: string[] = [];
  const ranked = bins
    .filter((bin) => bin.weight / total > 0.04)
    .sort((a, b) => b.weight - a.weight);
  for (const bin of ranked) {
    const colour = rgbToHex([
      bin.red / bin.weight,
      bin.green / bin.weight,
      bin.blue / bin.weight,
    ]);
    const hue = hexToHsl(colour)[0];
    // skip a colour that is only a shade of one already picked
    if (picked.every((other) => hueGap(hexToHsl(other)[0], hue) >= 30)) {
      picked.push(colour);
    }
    if (picked.length === limit) break;
  }
  return picked;
}

// Several palettes built around the logo's colours. Each is checked so text is
// readable on its background and buttons stand out.
export function suggestPalettes(logoColours: string[]): SuggestedPalette[] {
  const main = logoColours[0];
  if (!main) return [];
  const [hue, saturation] = hexToHsl(main);
  const second =
    logoColours[1] ??
    hslToHex([hue + 180, clamp(saturation * 0.8, 0.35, 0.75), 0.5]);
  const secondHue = hexToHsl(second)[0];
  const rich = clamp(saturation, 0.3, 0.9);

  const finish = (
    name: string,
    note: string,
    palette: Palette,
  ): SuggestedPalette => {
    const neutral = ensureContrast(palette.neutral, palette.background, 10);
    return {
      name,
      note,
      background: palette.background,
      neutral,
      primary: ensureContrast(palette.primary, palette.background, 4.5),
      secondary: palette.secondary,
      accent: ensureContrast(palette.accent, palette.background, 3),
    };
  };

  return [
    finish("Clean light", "White pages with your logo colour on buttons.", {
      background: WHITE,
      neutral: hslToHex([hue, 0.18, 0.11]),
      primary: main,
      secondary: hslToHex([hue, rich * 0.7, 0.18]),
      accent: second,
    }),
    finish("Soft tint", "A light tint of your logo colour behind everything.", {
      background: hslToHex([hue, 0.35, 0.97]),
      neutral: hslToHex([hue, 0.25, 0.13]),
      primary: main,
      secondary: hslToHex([hue, rich * 0.75, 0.24]),
      accent: second,
    }),
    finish("Cream", "Warm off-white pages with your logo colour.", {
      background: hslToHex([40, 0.45, 0.96]),
      neutral: hslToHex([30, 0.2, 0.13]),
      primary: main,
      secondary: hslToHex([hue, rich * 0.6, 0.2]),
      accent: second,
    }),
    finish(
      "Dark showroom",
      "Near-black pages; your logo colour glows on top.",
      {
        background: hslToHex([hue, 0.14, 0.06]),
        neutral: hslToHex([hue, 0.12, 0.94]),
        primary: hslToHex([hue, rich, 0.56]),
        secondary: hslToHex([hue, 0.3, 0.12]),
        accent: hslToHex([secondHue, 0.75, 0.62]),
      },
    ),
    finish("Slate", "Cool dark grey pages; your logo colour stands out.", {
      background: hslToHex([215, 0.25, 0.14]),
      neutral: hslToHex([215, 0.2, 0.94]),
      primary: hslToHex([hue, rich, 0.6]),
      secondary: hslToHex([215, 0.3, 0.09]),
      accent: hslToHex([secondHue, 0.7, 0.66]),
    }),
    finish("Colour block", "Your logo colour fills the whole page.", {
      background: ensureContrast(hslToHex([hue, rich, 0.27]), WHITE, 9),
      neutral: hslToHex([hue, 0.3, 0.96]),
      primary: hslToHex([hue, 0.25, 0.95]),
      secondary: hslToHex([hue, rich, 0.16]),
      accent: hslToHex([secondHue, 0.8, 0.72]),
    }),
    finish("Midnight", "A deep dark tone taken from your second logo colour.", {
      background: hslToHex([secondHue, 0.3, 0.08]),
      neutral: hslToHex([secondHue, 0.15, 0.94]),
      primary: hslToHex([hue, rich, 0.58]),
      secondary: hslToHex([secondHue, 0.4, 0.16]),
      accent: hslToHex([hue, clamp(rich * 0.8, 0.3, 0.8), 0.72]),
    }),
    // the Classic theme's colours (SPEC 27): grey pages, a near-black header
    // and footer, the logo colour on buttons; the grey is just dark enough for
    // a gold or yellow logo colour to keep 4.5:1 on it
    finish(
      "Charcoal",
      "Grey pages, a black header and footer, your logo colour on buttons.",
      {
        background: "#424240",
        neutral: "#ffffff",
        primary: main,
        secondary: "#1e1e1e",
        accent: main,
      },
    ),
    finish(
      "Black and brand",
      "Black buttons, with your logo colour as the highlight.",
      {
        background: WHITE,
        neutral: "#111111",
        primary: hslToHex([hue, 0.12, 0.1]),
        secondary: hslToHex([hue, rich, 0.3]),
        accent: main,
      },
    ),
  ];
}

// palettes from one colour, for a dealer with no logo or a black and white one
export function suggestFromColour(colour: string): SuggestedPalette[] {
  return suggestPalettes([colour]);
}

export type PaletteInput = {
  brand: string;
  brandForeground?: string;
  secondary?: string;
  accent?: string;
  background?: string;
  neutral?: string;
  style?: "light" | "dark";
};

const LIGHT = { background: WHITE, neutral: "#0a0a0a" };
const DARK = { background: "#0a0a0a", neutral: "#fafafa" };
const DEFAULT_SECONDARY = "#0a0a0a";

// the five colours a site really uses, with the defaults filled in
export function resolvePalette(theme: PaletteInput): Palette {
  const base = theme.style === "dark" ? DARK : LIGHT;
  const background = theme.background ?? base.background;
  return {
    primary: theme.brand,
    secondary: theme.secondary ?? DEFAULT_SECONDARY,
    accent: theme.accent ?? theme.brand,
    background,
    neutral:
      theme.neutral ??
      (theme.background ? readableOn(background) : base.neutral),
  };
}

// The CSS variables that put a palette on the public site, and whether the
// result counts as dark. Without a saved background the style's own colours stay.
export function paletteVars(theme: PaletteInput): {
  vars: Record<string, string>;
  dark: boolean;
} {
  const { secondary, accent, background, neutral } = resolvePalette(theme);
  const dark = isDarkColour(background);
  const vars: Record<string, string> = {
    "--site-accent": accent,
    // the coloured word of a two-tone heading: large text needs 3:1
    "--heading-accent": ensureContrast(theme.brand, background, 3),
    "--site-accent-foreground": theme.accent
      ? readableOn(accent)
      : (theme.brandForeground ?? readableOn(accent)),
  };
  if (theme.secondary) {
    vars["--site-secondary"] = secondary;
    vars["--site-secondary-foreground"] = readableOn(secondary);
  }

  if (theme.background || theme.neutral) {
    const card = dark
      ? mix(background, neutral, 0.07)
      : mix(background, WHITE, 0.6);
    const muted = mix(background, neutral, dark ? 0.12 : 0.04);
    const border = mix(background, neutral, dark ? 0.14 : 0.1);
    Object.assign(vars, {
      "--background": background,
      "--foreground": neutral,
      "--card": card,
      "--card-foreground": neutral,
      "--popover": card,
      "--popover-foreground": neutral,
      "--primary": neutral,
      "--primary-foreground": background,
      "--secondary": muted,
      "--secondary-foreground": neutral,
      "--accent": muted,
      "--accent-foreground": neutral,
      "--muted": muted,
      "--muted-foreground": ensureContrast(
        mix(neutral, background, 0.38),
        muted,
        4.5,
      ),
      "--border": border,
      "--input": dark ? mix(background, neutral, 0.2) : border,
      "--ring": mix(background, neutral, 0.45),
    });
  }
  return { vars, dark };
}
