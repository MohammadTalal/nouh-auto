import { describe, expect, it } from "vitest";
import { contrastRatio } from "@/lib/validation/dealer-settings";
import { FORM_PARSERS, isGoogleMapsUrl } from "@/lib/validation/forms";

function form(values: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

describe("settings form parsers", () => {
  it("turns percentages into basis points", () => {
    const parsed = FORM_PARSERS.features(
      form({
        taxRate: "13",
        interestRate: "7.99",
        termMonths: "60",
        priceDisclaimer: "Plus HST and licensing.",
        feature_sold: "on",
      }),
    );
    expect(parsed).toMatchObject({
      ok: true,
      data: {
        taxRateBps: 1300,
        defaultInterestRateBps: 799,
        defaultTermMonths: 60,
        features: { sold: true, reviews: false },
      },
    });
  });

  it("rejects a financing link that is not https", () => {
    const parsed = FORM_PARSERS.features(
      form({
        taxRate: "13",
        interestRate: "7.99",
        termMonths: "60",
        priceDisclaimer: "x",
        financingUrl: "javascript:alert(1)",
      }),
    );
    expect(parsed.ok).toBe(false);
  });

  it("reads hours and treats empty days as closed", () => {
    const parsed = FORM_PARSERS.hours(
      form({ open_1: "10:00", close_1: "18:00", closed_0: "on" }),
    );
    expect(parsed.ok && parsed.data[1]).toEqual({
      day: 1,
      open: "10:00",
      close: "18:00",
    });
    expect(parsed.ok && parsed.data[0]).toEqual({
      day: 0,
      open: null,
      close: null,
    });
    expect(parsed.ok && parsed.data).toHaveLength(7);
  });

  it("rejects a day that closes before it opens", () => {
    expect(
      FORM_PARSERS.hours(form({ open_2: "18:00", close_2: "10:00" })).ok,
    ).toBe(false);
  });

  it("splits lead emails and rejects a bad one", () => {
    expect(
      FORM_PARSERS.leadEmails(form({ leadEmails: "a@x.test\nb@x.test, " })),
    ).toEqual({ ok: true, data: ["a@x.test", "b@x.test"] });
    expect(FORM_PARSERS.leadEmails(form({ leadEmails: "nope" })).ok).toBe(
      false,
    );
  });

  it("needs every home section exactly once", () => {
    const partial = JSON.stringify([{ key: "hero", enabled: true }]);
    expect(FORM_PARSERS.home(form({ homeSections: partial })).ok).toBe(false);
  });

  it("uses an automatic text colour when asked", () => {
    const parsed = FORM_PARSERS.branding(
      form({
        brand: "#D9480F",
        brandForeground: "#000000",
        autoForeground: "on",
        radius: "md",
        font: "sans",
      }),
    );
    expect(parsed.ok && parsed.data.brandForeground).toBeUndefined();
  });
});

describe("map and contrast helpers", () => {
  it("allows only Google Maps embeds", () => {
    expect(isGoogleMapsUrl("https://www.google.com/maps/embed?pb=abc")).toBe(
      true,
    );
    expect(isGoogleMapsUrl("https://evil.example/maps")).toBe(false);
    expect(isGoogleMapsUrl("http://www.google.com/maps")).toBe(false);
    expect(isGoogleMapsUrl("not a url")).toBe(false);
  });

  it("measures contrast", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 0);
    expect(contrastRatio("#ffff00", "#ffffff")).toBeLessThan(4.5);
  });
});
