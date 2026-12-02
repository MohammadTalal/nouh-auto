import { describe, expect, it } from "vitest";
import { carGridClass, siteClasses } from "@/lib/theme/layout";
import { lookFields, LOOKS } from "@/lib/theme/looks";
import { suggestPalettes } from "@/lib/theme/palette";
import { themeSchema } from "@/lib/validation/dealer-settings";
import { FORM_PARSERS } from "@/lib/validation/forms";

const form = (values: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
};

describe("ready-made themes", () => {
  it("has thirty-six themes with unique names", () => {
    expect(LOOKS).toHaveLength(36);
    expect(new Set(LOOKS.map((look) => look.name)).size).toBe(36);
  });

  it("uses a palette that exists and saves through the branding form", () => {
    const palettes = suggestPalettes(["#0f766e", "#f59e0b"]);
    for (const look of LOOKS) {
      const palette = palettes.find((entry) => entry.name === look.palette);
      expect(palette, look.name).toBeDefined();
      const { name, note, palette: paletteName, ...fields } = look;
      const parsed = FORM_PARSERS.branding(
        form({
          ...Object.fromEntries(
            Object.entries(fields)
              .filter(([, value]) => value !== null)
              .map(([key, value]) => [key, String(value)]),
          ),
          brand: palette!.primary,
          autoForeground: "on",
          secondary: palette!.secondary,
          accent: palette!.accent,
          background: palette!.background,
          neutral: palette!.neutral,
        }),
      );
      expect(parsed.ok, `${name} ${note} ${paletteName}`).toBe(true);
      // and what was saved reads back as the same look
      if (parsed.ok) {
        const saved = themeSchema.parse(parsed.data);
        expect(lookFields(saved, saved.style === "dark")).toEqual(fields);
      }
    }
  });

  it("gives no two themes the same look", () => {
    const keys = LOOKS.map((look) =>
      JSON.stringify(
        Object.entries(look).filter(
          ([key]) => key !== "name" && key !== "note",
        ),
      ),
    );
    expect(new Set(keys).size).toBe(LOOKS.length);
  });
});

describe("layout choices", () => {
  it("keeps a theme readable when it holds a value this version does not know", () => {
    const theme = themeSchema.parse({
      brand: "#D9480F",
      heroLayout: "from-the-future",
      spacing: "huge",
    });
    expect(theme.brand).toBe("#D9480F");
    expect(theme.heroLayout).toBe("split");
    expect(theme.spacing).toBe("normal");
  });

  it("adds a class only for a choice that differs from the default", () => {
    const plain = themeSchema.parse({});
    expect(siteClasses(plain, false)).toBe("");
    expect(
      siteClasses(
        themeSchema.parse({
          headerStyle: "overlay",
          buttonShape: "pill",
          buttonStyle: "outline",
          sectionStyle: "slanted",
          spacing: "airy",
          headingFont: "serif",
        }),
        true,
      ),
    ).toBe(
      "heading-serif dark style-dark header-overlay buttons-pill buttons-outline sections-slanted spacing-airy",
    );
  });

  it("picks the car grid from the columns and the card layout", () => {
    expect(carGridClass(themeSchema.parse({ columns: "4" }))).toContain(
      "xl:grid-cols-4",
    );
    expect(
      carGridClass(themeSchema.parse({ cardLayout: "list" }), "narrow"),
    ).toBe("grid-cols-1");
  });

  it("rejects a layout value the form does not offer", () => {
    expect(
      FORM_PARSERS.branding(
        form({
          brand: "#D9480F",
          radius: "md",
          font: "sans",
          columns: "9",
        }),
      ).ok,
    ).toBe(false);
  });
});

describe("the Classic theme", () => {
  it("turns on every Classic part and uses the Charcoal colours", () => {
    const classic = LOOKS.find((item) => item.name === "Classic")!;
    expect(classic).toMatchObject({
      palette: "Charcoal",
      font: "titillium",
      headerStyle: "classic",
      menuStyle: "grouped",
      floatingDock: "bottomLeft",
      headingTone: "twoTone",
      bodyStyleLook: "drawings",
      featuredLayout: "carousel",
      reviewsLayout: "carousel",
      aboutStyle: "photoPanel",
      inventoryView: "list",
      filterStyle: "dropdowns",
      carPageLayout: "classic",
    });
    // gold buttons keep 4.5:1 on its page colour
    const charcoal = suggestPalettes(["#cdab54"]).find(
      (palette) => palette.name === "Charcoal",
    )!;
    expect(charcoal.primary).toBe("#cdab54");
    expect(charcoal.background).toBe("#424240");
  });

  it("leaves the Classic parts off in every other theme", () => {
    for (const item of LOOKS.filter((one) => one.name !== "Classic")) {
      expect(item.headerStyle, item.name).not.toBe("classic");
      expect(item.carPageLayout, item.name).toBe("standard");
      expect(item.menuStyle, item.name).toBe("flat");
    }
  });
});
