// Everything the Analytics page shows, from the raw facts (SPEC 25.1). Pure.
import {
  averageDaysToSell,
  change,
  countBy,
  inPeriod,
  leadsPerWeek,
  localDate,
  mostViewed,
  salesPerMonth,
  soldIn,
  stockAt,
  sumViews,
  type CarFacts,
  type Change,
  type Range,
} from "./index";
import { parseMoney } from "@/lib/finance/sale";

export const CAR_STATUSES = [
  "draft",
  "coming_soon",
  "available",
  "sold",
] as const;
export const LEAD_TYPES = [
  "contact",
  "vehicle_inquiry",
  "test_drive",
  "trade_in",
] as const;
type LeadType = (typeof LEAD_TYPES)[number];

export type Facts = {
  cars: Array<{
    id: string;
    title: string;
    status: CarFacts["status"];
    bodyType: string | null;
    createdAt: string;
    publishedAt: string | null;
    soldAt: string | null;
  }>;
  leads: Array<{ type: LeadType; createdAt: string }>;
  sales: Array<{ saleDate: string; sellingPrice: unknown }>;
  views: Array<{ vehicleId: string; day: string; views: number }>;
};

export type Stat = { value: number; previous: number; change: Change };

const stat = (value: number, previous: number): Stat => ({
  value,
  previous,
  change: change(value, previous),
});

export function buildReport(facts: Facts, range: Range, timeZone: string) {
  const day = (moment: string) => localDate(moment, timeZone);
  const cars: CarFacts[] = facts.cars.map((car) => ({
    id: car.id,
    title: car.title,
    status: car.status,
    bodyType: car.bodyType,
    listed: day(car.publishedAt ?? car.createdAt),
    sold: car.soldAt ? day(car.soldAt) : null,
  }));
  const leads = facts.leads.map((lead) => ({
    type: lead.type,
    date: day(lead.createdAt),
  }));
  const sales = facts.sales.map((sale) => ({
    date: sale.saleDate,
    cents:
      typeof sale.sellingPrice === "string"
        ? (parseMoney(sale.sellingPrice) ?? 0)
        : 0,
  }));
  const revenue = (period: Range["previous"]) =>
    sales
      .filter((sale) => inPeriod(sale.date, period))
      .reduce((sum, sale) => sum + sale.cents, 0);
  const leadCount = (period: Range["previous"]) =>
    leads.filter((lead) => inPeriod(lead.date, period)).length;

  const sold = soldIn(cars, range);
  return {
    stats: {
      inStock: stat(stockAt(cars, range.to), stockAt(cars, range.previous.to)),
      sold: stat(sold.length, soldIn(cars, range.previous).length),
      revenueCents: stat(revenue(range), revenue(range.previous)),
      leads: stat(leadCount(range), leadCount(range.previous)),
      views: stat(
        sumViews(facts.views, range),
        sumViews(facts.views, range.previous),
      ),
    },
    perMonth: salesPerMonth(sold, sales, range),
    leadsPerWeek: leadsPerWeek(leads, LEAD_TYPES, range),
    mostViewed: mostViewed(facts.views, cars, range),
    averageDaysToSell: averageDaysToSell(sold),
    soldCount: sold.length,
    byStatus: countBy(
      cars.map((car) => car.status),
      CAR_STATUSES,
    ),
    // cars for sale now, by body type, most first
    byBody: countBy(
      cars
        .filter(
          (car) => car.status === "available" || car.status === "coming_soon",
        )
        .map((car) => car.bodyType),
    ).sort((a, b) => b.count - a.count),
  };
}

export type Report = ReturnType<typeof buildReport>;
