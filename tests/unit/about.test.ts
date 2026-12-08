import { describe, expect, it } from "vitest";
import {
  defaultAboutTitle,
  resolveAbout,
  titleParts,
  whiteTextContrast,
} from "@/lib/site/about";
import { ABOUT_DEFAULTS, aboutFormSchema } from "@/lib/validation/about";
import {
  parseDealerSettings,
  themeSchema,
} from "@/lib/validation/dealer-settings";
import { FORM_PARSERS } from "@/lib/validation/forms";

const sectionsWith = (about?: unknown) =>
  parseDealerSettings({
    theme: {},
    hours: [],
    socials: {},
    features: {},
    home_sections: [{ key: "about", enabled: true, about }],
  }).homeSections;

// one RGBA pixel repeated
const fill = (rgb: [number, number, number], count = 100) => {
  const pixels = new Uint8ClampedArray(count * 4);
  for (let at = 0; at < pixels.length; at += 4) {
    pixels.set([...rgb, 255], at);
  }
  return pixels;
};

describe("About title", () => {
  it("splits out the **marked** words", () => {
    expect(titleParts("About Nouh **Auto**")).toEqual([
      { text: "About Nouh ", mark: false },
      { text: "Auto", mark: true },
    ]);
    expect(titleParts("**Welcome** to **us**")).toEqual([
      { text: "Welcome", mark: true },
      { text: " to ", mark: false },
      { text: "us", mark: true },
    ]);
    expect(titleParts("No marks")).toEqual([{ text: "No marks", mark: false }]);
  });

  it("falls back to the dealer's name", () => {
    expect(defaultAboutTitle("Lakeside", "none")).toBe("About Lakeside");
    expect(defaultAboutTitle("Lakeside", "background")).toBe(
      "Welcome to Lakeside",
    );
  });
});

describe("About settings", () => {
  it("uses the saved settings and keeps their picture", () => {
    const saved = { ...ABOUT_DEFAULTS, layout: "left", photo: "d/about-1.jpg" };
    const about = resolveAbout(sectionsWith(saved), themeSchema.parse({}));
    expect(about.layout).toBe("left");
    expect(about.photo).toBe("d/about-1.jpg");
  });

  it("turns the older Classic photo panel into a background picture", () => {
    const theme = themeSchema.parse({
      aboutStyle: "photoPanel",
      aboutPhoto: "d/about-2.jpg",
      headingStyle: "centered",
    });
    const about = resolveAbout(sectionsWith(), theme);
    expect(about).toMatchObject({
      layout: "background",
      photo: "d/about-2.jpg",
      titleAlign: "center",
    });
    expect(resolveAbout(sectionsWith(), themeSchema.parse({})).layout).toBe(
      "none",
    );
  });

  it("ignores stored settings that are broken", () => {
    const about = resolveAbout(
      sectionsWith({ layout: "sideways" }),
      themeSchema.parse({}),
    );
    expect(about.layout).toBe("none");
  });

  it("accepts a page or an https link for the button, nothing else", () => {
    const check = (buttonHref: string) =>
      aboutFormSchema.safeParse({ ...ABOUT_DEFAULTS, buttonHref }).success;
    expect(check("")).toBe(true);
    expect(check("/about")).toBe(true);
    expect(check("https://example.com/story")).toBe(true);
    expect(check("http://example.com")).toBe(false);
    expect(check("//evil.example")).toBe(false);
    expect(check("javascript:alert(1)")).toBe(false);
  });

  it("keeps the darkening between 0 and 80 %", () => {
    const check = (overlay: number) =>
      aboutFormSchema.safeParse({ ...ABOUT_DEFAULTS, overlay }).success;
    expect(check(0)).toBe(true);
    expect(check(80)).toBe(true);
    expect(check(90)).toBe(false);
  });

  it("saves through the home form without a picture path from the browser", () => {
    const sections = parseDealerSettings({
      theme: {},
      hours: [],
      socials: {},
      features: {},
      home_sections: [],
    }).homeSections;
    const data = new FormData();
    data.set("homeSections", JSON.stringify(sections));
    data.set(
      "about",
      JSON.stringify({
        ...ABOUT_DEFAULTS,
        title: "About **us**",
        photo: "someone-else/about.jpg",
      }),
    );
    const parsed = FORM_PARSERS.home(data);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      const about = parsed.data.homeSections.find(
        (section) => section.key === "about",
      )?.about;
      expect(about?.title).toBe("About **us**");
      expect(about?.photo).toBeUndefined();
    }
  });
});

describe("white text on a picture", () => {
  it("is readable on a dark picture and not on a white one", () => {
    expect(whiteTextContrast(fill([20, 20, 20]), 0)).toBeGreaterThan(4.5);
    expect(whiteTextContrast(fill([255, 255, 255]), 0)).toBeCloseTo(1, 1);
  });

  it("gets more readable as the picture is darkened", () => {
    const white = fill([255, 255, 255]);
    expect(whiteTextContrast(white, 60)).toBeGreaterThan(
      whiteTextContrast(white, 30),
    );
    expect(whiteTextContrast(white, 80)).toBeGreaterThan(4.5);
  });

  it("counts a bright patch, not only the average", () => {
    const mostlyDark = new Uint8ClampedArray([
      ...fill([0, 0, 0], 80),
      ...fill([255, 255, 255], 20),
    ]);
    expect(whiteTextContrast(mostlyDark, 0)).toBeLessThan(4.5);
  });
});
