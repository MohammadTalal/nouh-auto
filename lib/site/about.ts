import { ABOUT_DEFAULTS, type AboutSettings } from "@/lib/validation/about";
import type { HomeSections, Theme } from "@/lib/validation/dealer-settings";

// the title split into plain and highlighted parts: "About Nouh **Auto**"
export function titleParts(
  title: string,
): Array<{ text: string; mark: boolean }> {
  return title
    .split(/\*\*(.+?)\*\*/)
    .map((text, index) => ({ text, mark: index % 2 === 1 }))
    .filter((part) => part.text !== "");
}

// the About settings to show: the dealer's own, or ones made from older
// settings (the Classic theme's photo panel) when they have not saved any
export function resolveAbout(
  sections: HomeSections,
  theme: Theme,
): AboutSettings {
  const saved = sections.find((section) => section.key === "about")?.about;
  const centred = theme.headingStyle === "centered";
  if (saved) return { ...saved, photo: saved.photo ?? theme.aboutPhoto };
  const panel = theme.aboutStyle === "photoPanel" && Boolean(theme.aboutPhoto);
  return {
    ...ABOUT_DEFAULTS,
    titleAlign: centred ? "center" : "left",
    layout: panel ? "background" : "none",
    overlay: 55,
    photo: theme.aboutPhoto,
  };
}

// the title shown when the dealer has not written one
export const defaultAboutTitle = (name: string, layout: string) =>
  layout === "background" ? `Welcome to ${name}` : `About ${name}`;

// relative luminance of one sRGB channel value (0-255)
const linear = (value: number) => {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

// contrast of white text on a picture under a dark overlay (0-80 %). It
// takes the bright end of the picture (the 90th percentile), so text over
// a light patch is still counted. `pixels` is RGBA, as from a canvas.
export function whiteTextContrast(
  pixels: Uint8ClampedArray,
  overlay: number,
): number {
  const keep = 1 - overlay / 100;
  const levels: number[] = [];
  for (let at = 0; at + 3 < pixels.length; at += 4) {
    levels.push(
      0.2126 * linear(pixels[at] * keep) +
        0.7152 * linear(pixels[at + 1] * keep) +
        0.0722 * linear(pixels[at + 2] * keep),
    );
  }
  if (levels.length === 0) return 21;
  levels.sort((a, b) => a - b);
  const bright = levels[Math.floor((levels.length - 1) * 0.9)];
  return 1.05 / (bright + 0.05);
}
