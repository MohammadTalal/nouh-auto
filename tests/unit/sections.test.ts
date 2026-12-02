import { describe, expect, it } from "vitest";
import { contrast } from "@/lib/theme/palette";
import { sectionSurface, sectionSurfaces } from "@/lib/theme/sections";
import { homeSectionsSchema } from "@/lib/validation/dealer-settings";

const theme = {
  brand: "#e11d48",
  sectionBackground: "alternate" as const,
  sectionColourA: "#000000",
  sectionColourB: "#808080",
};

describe("section backgrounds", () => {
  it("keeps the theme's own look unless a pattern is picked", () => {
    expect(
      sectionSurface({ ...theme, sectionBackground: "theme" }, 0),
    ).toBeNull();
    // a pattern without a colour also keeps the theme's look
    expect(
      sectionSurface({ ...theme, sectionColourA: undefined }, 0),
    ).toBeNull();
  });

  it("takes turns with two colours, or uses one", () => {
    const colours = [0, 1, 2, 3].map(
      (place) => sectionSurface(theme, place)?.background,
    );
    expect(colours).toEqual(["#000000", "#808080", "#000000", "#808080"]);
    expect(
      sectionSurface({ ...theme, sectionBackground: "single" }, 1)?.background,
    ).toBe("#000000");
  });

  it("switches the text colour for contrast", () => {
    for (const background of ["#000000", "#808080", "#ffffff", "#f5d90a"]) {
      const surface = sectionSurface(theme, 0, background)!;
      expect(surface.vars["--background"]).toBe(background);
      expect(
        contrast(surface.vars["--foreground"], background),
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contrast(surface.vars["--muted-foreground"], surface.vars["--muted"]),
      ).toBeGreaterThanOrEqual(4.5);
    }
    expect(sectionSurface(theme, 0, "#000000")!.dark).toBe(true);
    expect(sectionSurface(theme, 0, "#ffffff")!.dark).toBe(false);
    // the dealer's brand and accent are not touched
    expect(sectionSurface(theme, 0)!.vars).not.toHaveProperty("--site-accent");
  });

  it("lets a section set its own background, and skips the hero", () => {
    const sections = homeSectionsSchema.parse([
      { key: "hero", enabled: true },
      { key: "highlights", enabled: true },
      { key: "about", enabled: false },
      { key: "featured", enabled: true, background: "#123456" },
      { key: "reviews", enabled: true },
    ]);
    const result = sectionSurfaces(theme, sections);
    expect(result.map((section) => section.key)).toEqual([
      "hero",
      "highlights",
      "featured",
      "reviews",
    ]);
    expect(result.map((section) => section.surface?.background)).toEqual([
      undefined,
      "#000000",
      "#123456",
      // the own colour still counts as a place in the pattern
      "#000000",
    ]);
  });

  it("drops a bad saved colour instead of the whole list", () => {
    const sections = homeSectionsSchema.parse([
      { key: "hero", enabled: true, background: "red" },
    ]);
    expect(sections).toEqual([{ key: "hero", enabled: true }]);
  });
});

describe("two-tone headings", () => {
  it("keep the brand colour where it reads, and adjust it where it does not", async () => {
    const { paletteVars, contrast } = await import("@/lib/theme/palette");
    // gold on a dark page: readable as it is
    const dark = paletteVars({ brand: "#cdab54", background: "#51514f" });
    expect(dark.vars["--heading-accent"]).toBe("#cdab54");
    // gold on white is too faint: darkened until it reads as large text
    const light = paletteVars({ brand: "#cdab54", background: "#ffffff" });
    expect(light.vars["--heading-accent"]).not.toBe("#cdab54");
    expect(
      contrast(light.vars["--heading-accent"], "#ffffff"),
    ).toBeGreaterThanOrEqual(3);
    // a section with its own colour gets its own heading colour
    const surface = sectionSurface(
      { ...theme, brand: "#cdab54" },
      0,
      "#ffffff",
    )!;
    expect(
      contrast(surface.vars["--heading-accent"], "#ffffff"),
    ).toBeGreaterThanOrEqual(3);
  });
});
