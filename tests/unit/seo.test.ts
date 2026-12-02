import { describe, expect, it } from "vitest";
import type { DealerPublic, VehicleDetail } from "@/lib/db/models";
import { canonicalInventoryPath, parseFilters } from "@/lib/inventory/filters";
import { siteNavGroups, siteNavItems } from "@/lib/inventory/links";
import { autoDealerLd, carLd } from "@/lib/seo/jsonld";
import { buildMetadata, dealerOrigin } from "@/lib/seo/meta";
import { shouldNoIndex } from "@/lib/tenant/host";
import { parseDealerSettings } from "@/lib/validation/dealer-settings";
import { vehicleFormSchema } from "@/lib/validation/vehicle";

const dealer = {
  id: "d1",
  slug: "test-motors",
  name: "Test Motors",
  phone: "416-555-0100",
  email: "sales@test.example",
  addressLine: "1 Main Street",
  city: "Toronto",
  province: "ON",
  postalCode: "A1A 1A1",
  logoUrl: null,
  heroImageUrl: null,
  primaryHostname: "www.testmotors.example",
  ...parseDealerSettings({
    theme: {},
    hours: [
      { day: 0, open: null, close: null },
      { day: 1, open: "10:00", close: "18:00" },
    ],
    socials: {},
    features: {},
    home_sections: [],
  }),
} as unknown as DealerPublic;

const car = {
  slug: "2019-honda-civic-lx-a1",
  status: "available",
  year: 2019,
  make: "Honda",
  model: "Civic",
  trim: "LX",
  odometerKm: 68000,
  priceCents: 1899500,
  specialPriceCents: null,
  callForPrice: false,
  stockNumber: "A1",
  vin: null,
  photos: [{ fullUrl: "https://files.example/a-full.webp" }],
  features: [],
} as unknown as VehicleDetail;

describe("canonical links", () => {
  it("always uses the primary hostname", () => {
    expect(dealerOrigin(dealer)).toBe("https://www.testmotors.example");
    const meta = buildMetadata(dealer, {
      title: "T",
      description: "D",
      path: "/inventory",
    });
    expect(meta.alternates?.canonical).toBe(
      "https://www.testmotors.example/inventory",
    );
  });

  it("keeps make and body filters, and drops every other filter", () => {
    const path = (query: Record<string, string>) =>
      canonicalInventoryPath("/inventory", parseFilters(query));
    expect(path({})).toBe("/inventory");
    expect(path({ make: "Honda", body: "suv" })).toBe(
      "/inventory?make=Honda&body=suv",
    );
    expect(path({ make: "Honda", priceMax: "15000" })).toBe("/inventory");
    expect(path({ body: "suv", sort: "price_asc" })).toBe("/inventory");
    expect(path({ body: "suv", page: "2" })).toBe("/inventory");
  });
});

describe("structured data", () => {
  it("describes the dealership with address and open days only", () => {
    const data = autoDealerLd(dealer);
    expect(data["@type"]).toBe("AutoDealer");
    expect(data.address).toMatchObject({
      streetAddress: "1 Main Street",
      addressLocality: "Toronto",
      addressCountry: "CA",
    });
    expect(data.openingHoursSpecification).toEqual([
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: "https://schema.org/Monday",
        opens: "10:00",
        closes: "18:00",
      },
    ]);
    expect(data).not.toHaveProperty("logo");
  });

  it("describes a car with an offer in CAD", () => {
    const data = carLd(dealer, car);
    expect(data["@type"]).toBe("Car");
    expect(data.offers).toMatchObject({
      price: "18995.00",
      priceCurrency: "CAD",
      availability: "https://schema.org/InStock",
      url: "https://www.testmotors.example/inventory/2019-honda-civic-lx-a1",
    });
    expect(data.mileageFromOdometer).toMatchObject({
      value: 68000,
      unitCode: "KMT",
    });
  });

  it("shows no price for a sold car or a call-for-price car", () => {
    const sold = carLd(dealer, { ...car, status: "sold" });
    expect(sold.offers).not.toHaveProperty("price");
    expect(sold.offers.availability).toBe("https://schema.org/SoldOut");
    expect(
      carLd(dealer, { ...car, callForPrice: true }).offers,
    ).not.toHaveProperty("price");
  });
});

describe("indexing and price rules", () => {
  it("blocks indexing on a test address or an unknown host", () => {
    expect(shouldNoIndex(null)).toBe(true);
    expect(shouldNoIndex({ primaryHostname: "nouhauto.netlify.app" })).toBe(
      true,
    );
    expect(shouldNoIndex({ primaryHostname: "www.nouhauto.ca" })).toBe(false);
  });

  it("has one all-in price and no fee fields (SPEC 17)", () => {
    const fields = Object.keys(vehicleFormSchema.shape);
    expect(
      fields.filter((name) => /fee|freight|admin|levy/i.test(name)),
    ).toEqual([]);
    expect(fields.filter((name) => /price/i.test(name))).toEqual([
      "priceDollars",
      "specialPriceDollars",
      "callForPrice",
    ]);
  });
});

describe("the public menu", () => {
  const links = (features: Record<string, boolean>) =>
    siteNavItems({
      ...dealer,
      features: { ...dealer.features, ...features },
    }).map((item) => item.href);

  it("shows every page by default", () => {
    expect(links({})).toEqual([
      "/inventory",
      "/coming-soon",
      "/sold",
      "/book-a-test-drive",
      "/trade-in",
      "/payment-calculator",
      "/about",
      "/team",
      "/reviews",
      "/contact",
    ]);
  });

  it("hides a page that is switched off, and always keeps inventory and contact", () => {
    const hidden = links({
      about: false,
      team: false,
      reviews: false,
      sold: false,
      comingSoon: false,
      testDrive: false,
      tradeIn: false,
      calculator: false,
    });
    expect(hidden).toEqual(["/inventory", "/contact"]);
  });
});

describe("the grouped menu", () => {
  const groups = (
    features: Record<string, boolean>,
    financingUrl: string | null = null,
  ) =>
    siteNavGroups({
      ...dealer,
      financingUrl,
      features: { ...dealer.features, ...features },
    }).map((entry) =>
      entry.items
        ? `${entry.label}: ${entry.items.map((item) => item.href).join(" ")}`
        : entry.href,
    );

  it("puts pages under Inventory, Financing and Dealership", () => {
    expect(groups({ financing: true }, "https://finance.example.com")).toEqual([
      "/",
      "Inventory: /inventory /coming-soon /sold",
      "/book-a-test-drive",
      "/trade-in",
      "Financing: /payment-calculator https://finance.example.com",
      "Dealership: /about /team /reviews",
      "/contact",
    ]);
  });

  it("turns a group of one into a link and drops an empty one", () => {
    expect(
      groups({
        comingSoon: false,
        sold: false,
        financing: false,
        about: false,
        team: false,
        reviews: false,
      }),
    ).toEqual([
      "/",
      "/inventory",
      "/book-a-test-drive",
      "/trade-in",
      "/payment-calculator",
      "/contact",
    ]);
  });
});
