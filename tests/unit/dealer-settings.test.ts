import { describe, expect, it } from "vitest";
import {
  contrastForeground,
  parseDealerSettings,
} from "@/lib/validation/dealer-settings";

const empty = {
  theme: {},
  hours: [],
  socials: {},
  features: {},
  home_sections: [],
};

describe("parseDealerSettings", () => {
  it("fills defaults for an empty row", () => {
    const settings = parseDealerSettings(empty);
    expect(settings.features.sold).toBe(true);
    expect(settings.theme.radius).toBe("md");
    expect(settings.homeSections).toHaveLength(8);
    expect(
      settings.homeSections.map((section) => section.key).slice(0, 2),
    ).toEqual(["hero", "highlights"]);
  });

  it("adds a section the dealer has not saved yet and keeps their order", () => {
    const settings = parseDealerSettings({
      ...empty,
      home_sections: [
        { key: "contact", enabled: true },
        { key: "hero", enabled: false },
        { key: "featured", enabled: true },
      ],
    });
    const keys = settings.homeSections.map((section) => section.key);
    expect(keys.indexOf("contact")).toBeLessThan(keys.indexOf("hero"));
    expect(keys).toHaveLength(8);
    expect(settings.homeSections.find((s) => s.key === "hero")?.enabled).toBe(
      false,
    );
    expect(
      settings.homeSections.find((s) => s.key === "highlights")?.enabled,
    ).toBe(true);
  });

  it("falls back to defaults when stored JSON is invalid", () => {
    const settings = parseDealerSettings({
      ...empty,
      theme: { brand: "red" },
      features: "nope",
    });
    expect(settings.theme.brand).toMatch(/^#[0-9a-f]{6}$/);
    expect(settings.features.team).toBe(true);
  });

  it("keeps a feature that is switched off", () => {
    const settings = parseDealerSettings({
      ...empty,
      features: { team: false },
    });
    expect(settings.features.team).toBe(false);
    expect(settings.features.reviews).toBe(true);
  });
});

describe("contrastForeground", () => {
  it("uses white on a dark colour and black on a light one", () => {
    expect(contrastForeground("#1d4ed8")).toBe("#ffffff");
    expect(contrastForeground("#fde047")).toBe("#000000");
  });
});
