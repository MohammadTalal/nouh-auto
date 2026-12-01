import {
  Car,
  ChartColumn,
  CircleDollarSign,
  Eye,
  Inbox,
  Timer,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { PageTitle, ToneIcon } from "@/components/admin/AdminParts";
import {
  GroupChart,
  SalesChart,
  StackedChart,
} from "@/components/admin/analytics/Charts";
import {
  ChartCard,
  DataTable,
  RangePicker,
  StatCard,
} from "@/components/admin/analytics/Parts";
import { CsvButton } from "@/components/admin/analytics/CsvButton";
import {
  LEAD_LABEL,
  LEAD_TONE,
  STATUS_LABEL,
  STATUS_TONE,
  tone,
} from "@/lib/admin/colours";
import { RANGE_LABELS, resolveRange } from "@/lib/analytics";
import { csvFileName } from "@/lib/analytics/csv";
import { buildReport, LEAD_TYPES } from "@/lib/analytics/report";
import { requireDealerMember } from "@/lib/auth/guards";
import { todayIn } from "@/lib/dates";
import { adminAnalyticsFacts } from "@/lib/db/analytics";
import { formatPrice } from "@/lib/inventory/format";
import { sessionClient } from "@/lib/supabase/session";
import { labelFor } from "@/lib/validation/constants";

const monthName = (month: string) =>
  new Intl.DateTimeFormat("en-CA", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${month}-01T00:00:00Z`));

const dayName = (date: string) =>
  new Intl.DateTimeFormat("en-CA", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));

const dollars = (cents: number) => Math.round(cents / 100);

// numbers and charts from the dealer's own data only (SPEC 25). Never cached.
export default async function AdminAnalyticsPage({
  params,
  searchParams,
}: PageProps<"/[dealer]/admin/analytics">) {
  const [{ dealer: slug }, query] = await Promise.all([params, searchParams]);
  const { dealer } = await requireDealerMember(slug);
  const range = resolveRange(query, todayIn(dealer.timezone));
  const facts = await adminAnalyticsFacts(
    await sessionClient(),
    dealer.id,
    range,
  );
  const report = buildReport(facts, range, dealer.timezone);
  const { stats } = report;

  const monthRows = report.perMonth.map((row) => ({
    label: monthName(row.month),
    sold: row.sold,
    revenue: dollars(row.revenueCents),
  }));
  const weekRows = report.leadsPerWeek.map((row) => ({
    ...row,
    label: dayName(row.week),
  }));
  const statusRows = report.byStatus.map(({ key, count }) => ({
    label: STATUS_LABEL[key as keyof typeof STATUS_LABEL],
    count,
    color: tone(STATUS_TONE[key as keyof typeof STATUS_TONE]).chart,
  }));
  const bodyRows = report.byBody.map(({ key, count }) => ({
    label: key === "other" ? "Not set" : labelFor(key),
    count,
    color: tone("blue").chart,
  }));
  const viewedRows = report.mostViewed.map((car, at) => [
    at + 1,
    car.title,
    car.views,
  ]);

  return (
    <main className="flex max-w-6xl flex-col gap-6 p-4">
      <div className="flex flex-col gap-1">
        <PageTitle icon={ChartColumn} section="analytics">
          Analytics
        </PageTitle>
        <p className="text-sm text-muted-foreground">
          {RANGE_LABELS[range.key]}: {dayName(range.from)} to{" "}
          {dayName(range.to)}, compared with the {range.days} days before.
        </p>
      </div>

      <RangePicker range={range} />

      <section
        aria-label="Numbers for this period"
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
      >
        <StatCard
          icon={Car}
          colour="blue"
          label="Cars in stock"
          value={String(stats.inStock.value)}
          stat={stats.inStock}
        />
        <StatCard
          icon={CircleDollarSign}
          colour="red"
          label="Cars sold"
          value={String(stats.sold.value)}
          stat={stats.sold}
        />
        <StatCard
          icon={Wallet}
          colour="purple"
          label="Revenue"
          value={formatPrice(stats.revenueCents.value)}
          stat={stats.revenueCents}
        />
        <StatCard
          icon={Inbox}
          colour="amber"
          label="New leads"
          value={String(stats.leads.value)}
          stat={stats.leads}
        />
        <StatCard
          icon={Eye}
          colour="teal"
          label="Page views"
          value={String(stats.views.value)}
          stat={stats.views}
        />
      </section>
      <p className="-mt-3 text-xs text-muted-foreground">
        Revenue is the selling price on final contracts, before tax and fees.
        Cars sold counts every car marked sold.
      </p>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard
          title="Cars sold and revenue per month"
          range={range}
          headers={["Month", "Cars sold", "Revenue ($)"]}
          rows={monthRows.map((row) => [row.label, row.sold, row.revenue])}
          empty={monthRows.every((row) => row.sold === 0 && row.revenue === 0)}
        >
          <SalesChart rows={monthRows} />
        </ChartCard>

        <ChartCard
          title="Leads per week by type"
          range={range}
          headers={["Week of", ...LEAD_TYPES.map((type) => LEAD_LABEL[type])]}
          rows={weekRows.map((row) => [
            row.label,
            ...LEAD_TYPES.map((type) => row[type]),
          ])}
          empty={stats.leads.value === 0}
        >
          <StackedChart
            rows={weekRows}
            series={LEAD_TYPES.map((type) => ({
              key: type,
              label: LEAD_LABEL[type],
              color: tone(LEAD_TONE[type]).chart,
            }))}
          />
        </ChartCard>

        <section className="flex min-w-0 flex-col gap-3 rounded-xl border p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">Most viewed cars</h2>
            {viewedRows.length > 0 && (
              <CsvButton
                label="Most viewed cars"
                fileName={csvFileName("Most viewed cars", range.from, range.to)}
                headers={["Rank", "Car", "Views"]}
                rows={viewedRows}
              />
            )}
          </div>
          {viewedRows.length === 0 ? (
            <p className="rounded-lg border border-dashed p-8 text-center font-medium">
              No data yet
            </p>
          ) : (
            <DataTable
              caption="Most viewed cars"
              headers={["Car", "Views"]}
              rows={report.mostViewed.map((car, at) => [
                <Link
                  key={car.id}
                  href={`/admin/inventory/${car.id}`}
                  className="flex min-h-11 items-center gap-2 hover:underline"
                >
                  <span className="w-5 text-muted-foreground tabular-nums">
                    {at + 1}
                  </span>
                  {car.title}
                </Link>,
                car.views,
              ])}
            />
          )}
        </section>

        <section className="flex min-w-0 flex-col gap-3 rounded-xl border p-4">
          <h2 className="font-semibold">Average days in stock before a sale</h2>
          {report.averageDaysToSell === null ? (
            <p className="rounded-lg border border-dashed p-8 text-center font-medium">
              No data yet
            </p>
          ) : (
            <div className="flex items-center gap-4">
              <ToneIcon icon={Timer} colour="purple" className="size-14" />
              <p>
                <span className="text-4xl font-semibold tabular-nums">
                  {report.averageDaysToSell}
                </span>{" "}
                {report.averageDaysToSell === 1 ? "day" : "days"}
                <span className="block text-sm text-muted-foreground">
                  for the {report.soldCount}{" "}
                  {report.soldCount === 1 ? "car" : "cars"} sold in this period
                </span>
              </p>
            </div>
          )}
        </section>

        <ChartCard
          title="Inventory by status"
          range={range}
          headers={["Status", "Cars"]}
          rows={statusRows.map((row) => [row.label, row.count])}
          empty={statusRows.every((row) => row.count === 0)}
        >
          <GroupChart rows={statusRows} />
        </ChartCard>

        <ChartCard
          title="Cars for sale by body type"
          range={range}
          headers={["Body type", "Cars"]}
          rows={bodyRows.map((row) => [row.label, row.count])}
          empty={bodyRows.length === 0}
        >
          <GroupChart rows={bodyRows} />
        </ChartCard>
      </div>
    </main>
  );
}
