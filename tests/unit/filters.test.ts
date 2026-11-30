import { describe, expect, it } from "vitest";
import {
  buildQuerySpec,
  countActiveFilters,
  inventoryHref,
  parseFilters,
} from "@/lib/inventory/filters";

describe("parseFilters", () => {
  it("uses defaults for an empty URL", () => {
    const filters = parseFilters({});
    expect(filters).toMatchObject({ make: [], sort: "newest", page: 1 });
    expect(countActiveFilters(filters)).toBe(0);
  });

  it("reads comma-separated and repeated values", () => {
    const filters = parseFilters({
      make: "Honda,Toyota",
      body: ["suv", "sedan,truck"],
      priceMax: "15000",
    });
    expect(filters.make).toEqual(["Honda", "Toyota"]);
    expect(filters.body).toEqual(["suv", "sedan", "truck"]);
    expect(filters.priceMax).toBe(15000);
    expect(countActiveFilters(filters)).toBe(3);
  });

  it("ignores unknown and invalid params instead of failing", () => {
    const filters = parseFilters({
      body: "spaceship,suv",
      yearMin: "abc",
      priceMax: "-5",
      sort: "cheapest",
      page: "0",
      hack: "1",
    });
    expect(filters.body).toEqual(["suv"]);
    expect(filters.yearMin).toBeUndefined();
    expect(filters.priceMax).toBeUndefined();
    expect(filters.sort).toBe("newest");
    expect(filters.page).toBe(1);
    expect(filters).not.toHaveProperty("hack");
  });

  it("keeps models only when exactly one make is picked", () => {
    expect(parseFilters({ make: "Honda", model: "Civic" }).model).toEqual([
      "Civic",
    ]);
    expect(parseFilters({ make: "Honda,Mazda", model: "Civic" }).model).toEqual(
      [],
    );
    expect(parseFilters({ model: "Civic" }).model).toEqual([]);
  });
});

describe("inventoryHref", () => {
  it("leaves defaults out of the link", () => {
    expect(inventoryHref("/inventory", parseFilters({}))).toBe("/inventory");
  });

  it("round-trips filters through the URL", () => {
    const filters = parseFilters({
      make: "Honda",
      model: "CR-V",
      body: "suv",
      priceMax: "15000",
      sort: "price_asc",
      page: "2",
    });
    const href = inventoryHref("/inventory", filters);
    expect(href).toBe(
      "/inventory?make=Honda&model=CR-V&body=suv&priceMax=15000&sort=price_asc&page=2",
    );
    const query = Object.fromEntries(new URLSearchParams(href.split("?")[1]));
    expect(parseFilters(query)).toEqual(filters);
  });
});

describe("buildQuerySpec", () => {
  it("sorts newest by published date, and sold cars by sold date", () => {
    const filters = parseFilters({});
    expect(buildQuerySpec(filters, "available").order[0]).toEqual({
      column: "published_at",
      ascending: false,
    });
    expect(buildQuerySpec(filters, "sold").order[0]).toEqual({
      column: "sold_at",
      ascending: false,
    });
  });

  it("compares prices in cents and leaves out cars with no price", () => {
    const spec = buildQuerySpec(
      parseFilters({ body: "suv", priceMin: "5000", priceMax: "15000" }),
      "available",
    );
    expect(spec.anyOf).toEqual([["body_type", ["suv"]]]);
    expect(spec.atLeast).toEqual([["effective_price_cents", 500000]]);
    expect(spec.atMost).toEqual([["effective_price_cents", 1500000]]);
    expect(spec.pricedOnly).toBe(true);
  });

  it("puts cars with no price last in a price sort", () => {
    const spec = buildQuerySpec(
      parseFilters({ sort: "price_desc" }),
      "available",
    );
    expect(spec.order.slice(0, 2)).toEqual([
      { column: "call_for_price", ascending: true },
      { column: "effective_price_cents", ascending: false },
    ]);
    expect(spec.pricedOnly).toBe(false);
  });

  it("pages 24 cars at a time", () => {
    const spec = buildQuerySpec(parseFilters({ page: "3" }), "available");
    expect([spec.from, spec.to]).toEqual([48, 71]);
  });

  it("maps year, km and the list filters to columns", () => {
    const spec = buildQuerySpec(
      parseFilters({
        yearMin: "2018",
        yearMax: "2022",
        kmMax: "100000",
        fuel: "hybrid",
        color: "Red",
        transmission: "manual",
      }),
      "available",
    );
    expect(spec.atLeast).toEqual([["year", 2018]]);
    expect(spec.atMost).toEqual([
      ["year", 2022],
      ["odometer_km", 100000],
    ]);
    expect(spec.anyOf).toEqual([
      ["transmission", ["manual"]],
      ["fuel_type", ["hybrid"]],
      ["exterior_color", ["Red"]],
    ]);
  });
});
