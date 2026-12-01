import { describe, expect, it } from "vitest";
import {
  averageDaysToSell,
  change,
  countBy,
  leadsPerWeek,
  localDate,
  monthsOf,
  mostViewed,
  resolveRange,
  salesPerMonth,
  soldIn,
  stockAt,
  sumViews,
  weekStart,
  weeksOf,
  type CarFacts,
} from "@/lib/analytics";
import { csvFileName, toCsv } from "@/lib/analytics/csv";

const today = "2026-12-01";

describe("date ranges", () => {
  it("covers the last 7, 30 and 90 days, today included", () => {
    expect(resolveRange({ range: "7d" }, today)).toMatchObject({
      from: "2026-11-25",
      to: today,
      days: 7,
      previous: { from: "2026-11-18", to: "2026-11-24" },
    });
    expect(resolveRange({ range: "30d" }, today)).toMatchObject({
      from: "2026-11-02",
      days: 30,
      previous: { from: "2026-10-03", to: "2026-11-01" },
    });
    expect(resolveRange({ range: "90d" }, today).from).toBe("2026-09-03");
  });

  it("starts this year on January 1", () => {
    const range = resolveRange({ range: "year" }, today);
    expect(range).toMatchObject({ from: "2026-01-01", to: today, days: 335 });
    expect(range.previous.to).toBe("2025-12-31");
  });

  it("takes a custom range, and falls back to 30 days when it is wrong", () => {
    expect(
      resolveRange(
        { range: "custom", from: "2026-03-01", to: "2026-03-31" },
        today,
      ),
    ).toMatchObject({
      key: "custom",
      days: 31,
      previous: { to: "2026-02-28" },
    });
    for (const query of [
      { range: "custom", from: "2026-03-31", to: "2026-03-01" },
      { range: "custom", from: "2026-02-30", to: "2026-03-01" },
      { range: "custom", from: "2026-11-01", to: "2027-01-01" },
      { range: "custom", from: "2020-01-01", to: "2026-01-01" },
      { range: "custom" },
      { range: "forever" },
      {},
    ]) {
      expect(resolveRange(query, today).key).toBe("30d");
    }
  });
});

describe("change", () => {
  it("compares with the period before", () => {
    expect(change(15, 10)).toEqual({ kind: "up", percent: 50 });
    expect(change(5, 10)).toEqual({ kind: "down", percent: 50 });
    expect(change(4, 4)).toEqual({ kind: "same" });
    expect(change(3, 0)).toEqual({ kind: "new" });
    expect(change(0, 0)).toEqual({ kind: "same" });
  });
});

describe("months and weeks", () => {
  it("lists every month and Monday the period touches", () => {
    expect(monthsOf({ from: "2026-11-15", to: "2027-02-01" })).toEqual([
      "2026-11",
      "2026-12",
      "2027-01",
      "2027-02",
    ]);
    expect(weekStart("2026-12-01")).toBe("2026-11-30"); // a Tuesday
    expect(weekStart("2026-11-30")).toBe("2026-11-30"); // a Monday
    expect(weekStart("2026-12-06")).toBe("2026-11-30"); // a Sunday
    expect(weeksOf({ from: "2026-11-25", to: "2026-12-01" })).toEqual([
      "2026-11-23",
      "2026-11-30",
    ]);
  });

  it("reads a moment as a date in the dealer's time zone", () => {
    expect(localDate("2026-12-01T03:00:00Z", "America/Toronto")).toBe(
      "2026-11-30",
    );
    expect(localDate("2026-12-01T15:00:00Z", "America/Toronto")).toBe(
      "2026-12-01",
    );
  });
});

const car = (over: Partial<CarFacts>): CarFacts => ({
  id: "a",
  title: "2020 Test Car",
  status: "available",
  bodyType: "suv",
  listed: "2026-10-01",
  sold: null,
  ...over,
});

describe("cars", () => {
  const cars = [
    car({ id: "a" }),
    car({ id: "b", status: "sold", listed: "2026-10-01", sold: "2026-11-10" }),
    car({ id: "c", status: "sold", listed: "2026-11-01", sold: "2026-11-21" }),
    car({ id: "d", status: "draft", listed: "2026-09-01" }),
    car({
      id: "e",
      status: "coming_soon",
      listed: "2026-11-28",
      bodyType: null,
    }),
  ];
  const period = { from: "2026-11-02", to: "2026-12-01" };

  it("counts the stock at the end of a day", () => {
    expect(stockAt(cars, "2026-12-01")).toBe(2); // a and e
    expect(stockAt(cars, "2026-11-01")).toBe(3); // a, b and c
    expect(stockAt(cars, "2026-09-30")).toBe(0);
  });

  it("finds the cars sold in the period and their average days in stock", () => {
    const sold = soldIn(cars, period);
    expect(sold.map((one) => one.id)).toEqual(["b", "c"]);
    expect(averageDaysToSell(sold)).toBe(30); // 40 and 20 days
    expect(averageDaysToSell([])).toBeNull();
  });

  it("counts by status in a fixed order, and by body type", () => {
    expect(
      countBy(
        cars.map((one) => one.status),
        ["draft", "coming_soon", "available", "sold"],
      ),
    ).toEqual([
      { key: "draft", count: 1 },
      { key: "coming_soon", count: 1 },
      { key: "available", count: 1 },
      { key: "sold", count: 2 },
    ]);
    expect(countBy(cars.map((one) => one.bodyType))).toEqual([
      { key: "suv", count: 4 },
      { key: "other", count: 1 },
    ]);
  });

  it("puts sales and revenue in their months", () => {
    const rows = salesPerMonth(
      soldIn(cars, period),
      [
        { date: "2026-11-10", cents: 600000 },
        { date: "2026-11-21", cents: 1250000 },
        { date: "2026-10-30", cents: 999 }, // before the period
      ],
      period,
    );
    expect(rows).toEqual([
      { month: "2026-11", sold: 2, revenueCents: 1850000 },
      { month: "2026-12", sold: 0, revenueCents: 0 },
    ]);
  });
});

describe("leads and views", () => {
  const period = { from: "2026-11-25", to: "2026-12-01" };

  it("counts leads per week and type", () => {
    const rows = leadsPerWeek(
      [
        { date: "2026-11-24", type: "contact" }, // before the period
        { date: "2026-11-25", type: "contact" },
        { date: "2026-11-29", type: "test_drive" },
        { date: "2026-11-30", type: "contact" },
      ],
      ["contact", "test_drive"] as const,
      period,
    );
    expect(rows).toEqual([
      { week: "2026-11-23", contact: 1, test_drive: 1 },
      { week: "2026-11-30", contact: 1, test_drive: 0 },
    ]);
  });

  it("finds the most viewed cars in the period", () => {
    const cars = [
      car({ id: "a", title: "A car" }),
      car({ id: "b", title: "B car" }),
      car({ id: "c", title: "C car" }),
    ];
    const views = [
      { vehicleId: "a", day: "2026-11-26", views: 3 },
      { vehicleId: "a", day: "2026-11-27", views: 4 },
      { vehicleId: "b", day: "2026-11-26", views: 9 },
      { vehicleId: "c", day: "2026-11-01", views: 50 }, // before the period
      { vehicleId: "gone", day: "2026-11-26", views: 99 }, // a deleted car
    ];
    expect(mostViewed(views, cars, period)).toEqual([
      { id: "b", title: "B car", views: 9 },
      { id: "a", title: "A car", views: 7 },
    ]);
    expect(mostViewed(views, cars, period, 1)).toHaveLength(1);
    expect(sumViews(views, period)).toBe(115);
  });
});

describe("CSV", () => {
  it("quotes what needs it and never runs a formula", () => {
    expect(
      toCsv(
        ["Car", "Views"],
        [
          ["2020 Honda, Civic", 12],
          ['The "best" car', 3],
          ["=HYPERLINK(1)", -4],
        ],
      ),
    ).toBe(
      'Car,Views\r\n"2020 Honda, Civic",12\r\n"The ""best"" car",3\r\n\'=HYPERLINK(1),-4',
    );
    expect(csvFileName("Leads per week", "2026-11-01", "2026-11-30")).toBe(
      "leads-per-week-2026-11-01-to-2026-11-30.csv",
    );
  });
});

describe("the report", () => {
  it("adds it all up in the dealer's time zone", async () => {
    const { buildReport } = await import("@/lib/analytics/report");
    const range = resolveRange({ range: "7d" }, "2026-12-01");
    const report = buildReport(
      {
        cars: [
          {
            id: "a",
            title: "2020 A",
            status: "available",
            bodyType: "suv",
            createdAt: "2026-10-01T12:00:00Z",
            publishedAt: null,
            soldAt: null,
          },
          {
            id: "b",
            title: "2019 B",
            status: "sold",
            bodyType: "sedan",
            createdAt: "2026-11-01T12:00:00Z",
            publishedAt: "2026-11-01T12:00:00Z",
            // 2:00 in UTC is still the 25th in Toronto: before the range
            soldAt: "2026-11-25T02:00:00Z",
          },
          {
            id: "c",
            title: "2018 C",
            status: "sold",
            bodyType: "sedan",
            createdAt: "2026-11-01T12:00:00Z",
            publishedAt: "2026-11-11T12:00:00Z",
            soldAt: "2026-11-30T15:00:00Z",
          },
        ],
        leads: [
          { type: "contact", createdAt: "2026-11-30T15:00:00Z" },
          { type: "test_drive", createdAt: "2026-11-20T15:00:00Z" },
        ],
        sales: [
          { saleDate: "2026-11-30", sellingPrice: "6,000.00" },
          { saleDate: "2026-11-20", sellingPrice: "4,000.00" },
          { saleDate: "2026-11-30", sellingPrice: null },
        ],
        views: [{ vehicleId: "c", day: "2026-11-29", views: 5 }],
      },
      range,
      "America/Toronto",
    );
    expect(report.stats.inStock).toMatchObject({ value: 1, previous: 2 });
    expect(report.stats.sold).toMatchObject({ value: 1, previous: 1 });
    expect(report.stats.revenueCents).toMatchObject({
      value: 600000,
      previous: 400000,
      change: { kind: "up", percent: 50 },
    });
    expect(report.stats.leads.value).toBe(1);
    expect(report.stats.views.value).toBe(5);
    expect(report.averageDaysToSell).toBe(19);
    expect(report.mostViewed).toEqual([{ id: "c", title: "2018 C", views: 5 }]);
    expect(report.byBody).toEqual([{ key: "suv", count: 1 }]);
  });
});
