// Analytics sums and groupings (SPEC 25). Pure: dates are "2026-12-01" strings
// in the dealer's time zone; the queries in lib/db/analytics.ts feed these.

export const RANGE_KEYS = ["7d", "30d", "90d", "year", "custom"] as const;
export type RangeKey = (typeof RANGE_KEYS)[number];

export const RANGE_LABELS: Record<RangeKey, string> = {
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  "90d": "Last 90 days",
  year: "This year",
  custom: "Custom",
};

export type Period = { from: string; to: string };
export type Range = Period & {
  key: RangeKey;
  days: number;
  // the period of the same length just before
  previous: Period;
};

const DAY = 24 * 60 * 60 * 1000;
const isoDate = /^\d{4}-\d{2}-\d{2}$/;
// a custom range may cover at most this many days
export const MAX_RANGE_DAYS = 731;

const toTime = (date: string) => Date.parse(`${date}T00:00:00Z`);
const fromTime = (time: number) => new Date(time).toISOString().slice(0, 10);
export const addDays = (date: string, days: number) =>
  fromTime(toTime(date) + days * DAY);
export const daysBetween = (from: string, to: string) =>
  Math.round((toTime(to) - toTime(from)) / DAY);

const realDate = (value: unknown): value is string =>
  typeof value === "string" &&
  isoDate.test(value) &&
  fromTime(toTime(value)) === value;

// the range asked for in the page address; anything odd falls back to 30 days
export function resolveRange(
  query: { range?: unknown; from?: unknown; to?: unknown },
  today: string,
): Range {
  const key = RANGE_KEYS.find((range) => range === query.range) ?? "30d";
  let from: string;
  let to = today;
  if (key === "custom") {
    const ok =
      realDate(query.from) &&
      realDate(query.to) &&
      query.from <= query.to &&
      query.to <= today &&
      daysBetween(query.from, query.to) < MAX_RANGE_DAYS;
    if (!ok) return resolveRange({ range: "30d" }, today);
    from = query.from as string;
    to = query.to as string;
  } else if (key === "year") {
    from = `${today.slice(0, 4)}-01-01`;
  } else {
    from = addDays(today, -(Number.parseInt(key, 10) - 1));
  }
  const days = daysBetween(from, to) + 1;
  const previousTo = addDays(from, -1);
  return {
    key,
    from,
    to,
    days,
    previous: { from: addDays(previousTo, -(days - 1)), to: previousTo },
  };
}

export const inPeriod = (date: string | null, period: Period) =>
  date !== null && date >= period.from && date <= period.to;

// a moment as a date in a time zone: "2026-12-01T03:00:00Z" in Toronto is "2026-11-30"
export function localDate(moment: string, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(moment));
}

export type Change =
  { kind: "same" } | { kind: "new" } | { kind: "up" | "down"; percent: number };

// this period against the one before, as a whole percentage
export function change(current: number, previous: number): Change {
  if (current === previous) return { kind: "same" };
  if (previous === 0) return { kind: "new" };
  const percent = Math.round((Math.abs(current - previous) / previous) * 100);
  return { kind: current > previous ? "up" : "down", percent };
}

// "2026-10", "2026-11", ... for every month the period touches
export function monthsOf(period: Period): string[] {
  const months: string[] = [];
  let year = Number(period.from.slice(0, 4));
  let month = Number(period.from.slice(5, 7));
  const last = period.to.slice(0, 7);
  for (;;) {
    const key = `${year}-${String(month).padStart(2, "0")}`;
    months.push(key);
    if (key >= last) return months;
    month += 1;
    if (month === 13) {
      month = 1;
      year += 1;
    }
  }
}

// the Monday on or before a date
export function weekStart(date: string): string {
  const weekday = new Date(toTime(date)).getUTCDay(); // 0 is Sunday
  return addDays(date, -((weekday + 6) % 7));
}

// the Monday of every week the period touches
export function weeksOf(period: Period): string[] {
  const weeks: string[] = [];
  for (let week = weekStart(period.from); week <= period.to;) {
    weeks.push(week);
    week = addDays(week, 7);
  }
  return weeks;
}

export type CarFacts = {
  id: string;
  title: string;
  status: "draft" | "coming_soon" | "available" | "sold";
  bodyType: string | null;
  // local dates
  listed: string; // published, or added when never published
  sold: string | null;
};

// cars for sale at the end of a day: listed by then, not sold by then, not a draft now
export function stockAt(cars: CarFacts[], date: string): number {
  return cars.filter(
    (car) =>
      car.status !== "draft" &&
      car.listed <= date &&
      (car.sold === null || car.sold > date),
  ).length;
}

export const soldIn = (cars: CarFacts[], period: Period) =>
  cars.filter((car) => inPeriod(car.sold, period));

// average whole days from listing to sale; null when nothing was sold
export function averageDaysToSell(sold: CarFacts[]): number | null {
  if (sold.length === 0) return null;
  const total = sold.reduce(
    (sum, car) => sum + Math.max(0, daysBetween(car.listed, car.sold!)),
    0,
  );
  return Math.round(total / sold.length);
}

// how many of each value, in the order given, then anything else
export function countBy<T extends string>(
  values: Array<T | null>,
  order: readonly T[] = [],
): Array<{ key: string; count: number }> {
  const counts = new Map<string, number>();
  for (const key of order) counts.set(key, 0);
  for (const value of values) {
    const key = value ?? "other";
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts].map(([key, count]) => ({ key, count }));
}

export type MonthRow = { month: string; sold: number; revenueCents: number };

export function salesPerMonth(
  sold: CarFacts[],
  sales: Array<{ date: string; cents: number }>,
  period: Period,
): MonthRow[] {
  return monthsOf(period).map((month) => ({
    month,
    sold: sold.filter((car) => car.sold?.startsWith(month)).length,
    revenueCents: sales
      .filter(
        (sale) => sale.date.startsWith(month) && inPeriod(sale.date, period),
      )
      .reduce((sum, sale) => sum + sale.cents, 0),
  }));
}

export function leadsPerWeek<T extends string>(
  leads: Array<{ date: string; type: T }>,
  types: readonly T[],
  period: Period,
): Array<{ week: string } & Record<T, number>> {
  return weeksOf(period).map((week) => {
    const end = addDays(week, 6);
    const row = { week } as { week: string } & Record<T, number>;
    for (const type of types) {
      row[type] = leads.filter(
        (lead) =>
          lead.type === type &&
          lead.date >= week &&
          lead.date <= end &&
          inPeriod(lead.date, period),
      ).length as (typeof row)[T];
    }
    return row;
  });
}

// the cars with the most views in the period, most first
export function mostViewed(
  views: Array<{ vehicleId: string; day: string; views: number }>,
  cars: CarFacts[],
  period: Period,
  limit = 10,
): Array<{ id: string; title: string; views: number }> {
  const totals = new Map<string, number>();
  for (const row of views) {
    if (!inPeriod(row.day, period)) continue;
    totals.set(row.vehicleId, (totals.get(row.vehicleId) ?? 0) + row.views);
  }
  const titles = new Map(cars.map((car) => [car.id, car.title]));
  return [...totals]
    .filter(([id, count]) => count > 0 && titles.has(id))
    .sort(
      (a, b) =>
        b[1] - a[1] || titles.get(a[0])!.localeCompare(titles.get(b[0])!),
    )
    .slice(0, limit)
    .map(([id, count]) => ({ id, title: titles.get(id)!, views: count }));
}

export const sumViews = (
  views: Array<{ day: string; views: number }>,
  period: Period,
) =>
  views
    .filter((row) => inPeriod(row.day, period))
    .reduce((sum, row) => sum + row.views, 0);
