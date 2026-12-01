import "server-only";
import { addDays, type Range } from "@/lib/analytics";
import type { Facts } from "@/lib/analytics/report";
import type { SessionClient } from "@/lib/supabase/session";

// Raw facts for the Analytics page (SPEC 25). Every query runs as the signed-in
// user, so Row Level Security keeps each dealer apart. Nothing here is cached.

export type AnalyticsFacts = Facts;

const PAGE = 1000;
const MAX_PAGES = 50;

// PostgREST returns at most 1000 rows at a time, so ask page by page
async function all<T>(
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null }>,
): Promise<T[]> {
  const rows: T[] = [];
  for (let at = 0; at < MAX_PAGES; at++) {
    const { data } = await page(at * PAGE, at * PAGE + PAGE - 1);
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE) break;
  }
  return rows;
}

export async function adminAnalyticsFacts(
  supabase: SessionClient,
  dealerId: string,
  range: Range,
): Promise<AnalyticsFacts> {
  // a day either side, so every moment that is in the range in the dealer's time zone is read
  const since = `${addDays(range.previous.from, -1)}T00:00:00Z`;
  const until = `${addDays(range.to, 2)}T00:00:00Z`;

  const [cars, leads, sales, views] = await Promise.all([
    all((from, to) =>
      supabase
        .from("vehicles")
        .select(
          "id, status, body_type, year, make, model, trim, created_at, published_at, sold_at",
        )
        .eq("dealer_id", dealerId)
        .order("id")
        .range(from, to),
    ),
    all((from, to) =>
      supabase
        .from("leads")
        .select("type, created_at")
        .eq("dealer_id", dealerId)
        .gte("created_at", since)
        .lt("created_at", until)
        .order("created_at")
        .range(from, to),
    ),
    all((from, to) =>
      supabase
        .from("sales")
        .select("id, sale_date, selling_price:snapshot->details->>sellingPrice")
        .eq("dealer_id", dealerId)
        .eq("status", "final")
        .gte("sale_date", range.previous.from)
        .lte("sale_date", range.to)
        .order("id")
        .range(from, to),
    ),
    all((from, to) =>
      supabase
        .from("vehicle_views")
        .select("vehicle_id, day, views")
        .eq("dealer_id", dealerId)
        .gte("day", range.previous.from)
        .lte("day", range.to)
        .order("vehicle_id")
        .order("day")
        .range(from, to),
    ),
  ]);

  return {
    cars: cars.map((row) => ({
      id: row.id,
      title: [row.year, row.make, row.model, row.trim]
        .filter(Boolean)
        .join(" "),
      status: row.status,
      bodyType: row.body_type,
      createdAt: row.created_at,
      publishedAt: row.published_at,
      soldAt: row.sold_at,
    })),
    leads: leads.map((row) => ({ type: row.type, createdAt: row.created_at })),
    sales: sales.map((row) => ({
      saleDate: row.sale_date,
      sellingPrice: row.selling_price,
    })),
    views: views.map((row) => ({
      vehicleId: row.vehicle_id,
      day: row.day,
      views: row.views,
    })),
  };
}
