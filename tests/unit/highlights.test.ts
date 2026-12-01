import { describe, expect, it } from "vitest";
import { defaultHighlights, highlightHref } from "@/lib/inventory/highlights";
import {
  featuresSchema,
  HOME_SECTION_KEYS,
  themeSchema,
} from "@/lib/validation/dealer-settings";
import { FORM_PARSERS } from "@/lib/validation/forms";

const features = featuresSchema.parse({});
const homeForm = (highlights: string) => {
  const data = new FormData();
  data.set("highlights", highlights);
  data.set(
    "homeSections",
    JSON.stringify(HOME_SECTION_KEYS.map((key) => ({ key, enabled: true }))),
  );
  return FORM_PARSERS.home(data);
};

describe("highlights", () => {
  it("follows the dealer's features until they write their own", () => {
    const all = defaultHighlights({ features, priceDisclaimer: "Plus HST." });
    expect(all.map((item) => item.title)).toEqual([
      "Clear pricing",
      "Financing available",
      "Trade-ins welcome",
      "Test drives",
    ]);
    expect(all[0].text).toBe("Plus HST.");
    expect(
      defaultHighlights({
        features: { ...features, tradeIn: false },
        priceDisclaimer: "Plus HST.",
      }),
    ).toHaveLength(3);
  });

  it("links to a page only while that page is on", () => {
    const source = { features, financingUrl: "https://bank.example/apply" };
    expect(highlightHref("financing", source)).toBe(
      "https://bank.example/apply",
    );
    expect(highlightHref("testDrive", source)).toBe("/book-a-test-drive");
    expect(highlightHref("none", source)).toBeNull();
    expect(
      highlightHref("tradeIn", {
        ...source,
        features: { ...features, tradeIn: false },
      }),
    ).toBeNull();
    expect(
      highlightHref("financing", { features, financingUrl: "javascript:1" }),
    ).toBe("/contact");
  });

  it("saves one to four of the dealer's own and nothing else", () => {
    const item = { icon: "shield", title: "Certified", link: "none" };
    expect(homeForm("")).toMatchObject({ ok: true });
    expect(homeForm("").ok && homeForm("")).not.toHaveProperty(
      "data.highlights.0",
    );
    expect(homeForm(JSON.stringify([item]))).toMatchObject({
      ok: true,
      data: { highlights: [item] },
    });
    expect(homeForm(JSON.stringify(Array(5).fill(item))).ok).toBe(false);
    expect(homeForm("[]").ok).toBe(false);
    expect(homeForm(JSON.stringify([{ ...item, title: " " }])).ok).toBe(false);
    expect(homeForm(JSON.stringify([{ ...item, icon: "rocket" }])).ok).toBe(
      false,
    );
    expect(
      homeForm(JSON.stringify([{ ...item, link: "https://x.test" }])).ok,
    ).toBe(false);
    expect(homeForm("not json").ok).toBe(false);
  });

  it("drops a broken stored list without losing the rest of the theme", () => {
    const theme = themeSchema.parse({
      brand: "#D9480F",
      highlights: [{ icon: "nope" }],
      heroTextOpacity: 500,
    });
    expect(theme.brand).toBe("#D9480F");
    expect(theme.highlights).toBeUndefined();
    expect(theme.heroTextOpacity).toBeUndefined();
  });
});
