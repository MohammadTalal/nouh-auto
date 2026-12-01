import {
  ArrowDownRight,
  ArrowUpRight,
  ChartNoAxesColumn,
  Minus,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { ToneIcon } from "@/components/admin/AdminParts";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { tone, type ToneName } from "@/lib/admin/colours";
import { RANGE_LABELS, type Range, type RangeKey } from "@/lib/analytics";
import type { Stat } from "@/lib/analytics/report";
import { csvFileName } from "@/lib/analytics/csv";
import { cn } from "@/lib/utils";
import { CsvButton } from "./CsvButton";

const PRESETS: RangeKey[] = ["7d", "30d", "90d", "year"];

// the date range: four ready ranges and a custom one, kept in the page address
export function RangePicker({ range }: { range: Range }) {
  return (
    <div className="flex flex-col gap-3">
      <nav aria-label="Date range" className="flex flex-wrap gap-2">
        {PRESETS.map((key) => (
          <Link
            key={key}
            href={`/admin/analytics?range=${key}`}
            aria-current={range.key === key ? "page" : undefined}
            className={cn(
              buttonVariants({
                variant: range.key === key ? "default" : "outline",
              }),
              "h-11 px-4",
            )}
          >
            {RANGE_LABELS[key]}
          </Link>
        ))}
      </nav>
      <form
        className="flex flex-wrap items-end gap-2"
        action="/admin/analytics"
      >
        <input type="hidden" name="range" value="custom" />
        <label className="flex flex-col gap-1 text-sm">
          From
          <Input
            type="date"
            name="from"
            required
            defaultValue={range.from}
            className="h-11"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          To
          <Input
            type="date"
            name="to"
            required
            defaultValue={range.to}
            className="h-11"
          />
        </label>
        <button
          type="submit"
          className={cn(
            buttonVariants({
              variant: range.key === "custom" ? "default" : "outline",
            }),
            "h-11 px-4",
          )}
        >
          Custom range
        </button>
      </form>
    </div>
  );
}

// a number with its change against the period before; never colour alone
export function StatCard({
  icon,
  colour,
  label,
  value,
  stat,
}: {
  icon: LucideIcon;
  colour: ToneName;
  label: string;
  value: string;
  stat: Stat;
}) {
  const { change } = stat;
  const ChangeIcon =
    change.kind === "up"
      ? ArrowUpRight
      : change.kind === "down"
        ? ArrowDownRight
        : change.kind === "new"
          ? Sparkles
          : Minus;
  const text =
    change.kind === "up"
      ? `Up ${change.percent}%`
      : change.kind === "down"
        ? `Down ${change.percent}%`
        : change.kind === "new"
          ? "New"
          : "No change";
  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-xl border p-4",
        tone(colour).soft,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium">{label}</p>
        <ToneIcon
          icon={icon}
          colour={colour}
          className="bg-background/70 dark:bg-background/40"
        />
      </div>
      <p className="text-2xl font-semibold tabular-nums">{value}</p>
      <p className="flex items-start gap-1 text-xs text-muted-foreground">
        <ChangeIcon aria-hidden className="mt-px size-3.5 shrink-0" />
        <span>{text} vs. the period before</span>
      </p>
    </div>
  );
}

// a chart with its numbers in a table below, and a CSV of that table
export function ChartCard({
  title,
  range,
  headers,
  rows,
  empty,
  children,
}: {
  title: string;
  range: Range;
  headers: string[];
  rows: Array<Array<string | number>>;
  empty: boolean;
  children?: React.ReactNode;
}) {
  return (
    <section className="flex min-w-0 flex-col gap-3 rounded-xl border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">{title}</h2>
        {!empty && (
          <CsvButton
            label={title}
            fileName={csvFileName(title, range.from, range.to)}
            headers={headers}
            rows={rows}
          />
        )}
      </div>
      {empty ? (
        <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed p-8 text-center">
          <ChartNoAxesColumn
            aria-hidden
            className="size-8 text-muted-foreground"
          />
          <p className="font-medium">No data yet</p>
        </div>
      ) : (
        <>
          {children}
          <details className="text-sm">
            <summary className="flex min-h-11 cursor-pointer items-center text-muted-foreground">
              Show the numbers
            </summary>
            <DataTable caption={title} headers={headers} rows={rows} />
          </details>
        </>
      )}
    </section>
  );
}

export function DataTable({
  caption,
  headers,
  rows,
}: {
  caption: string;
  headers: string[];
  rows: Array<Array<React.ReactNode>>;
}) {
  return (
    <div className="relative overflow-x-auto rounded-lg border">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-muted text-xs text-muted-foreground">
          <tr>
            {headers.map((header, at) => (
              <th
                key={header}
                scope="col"
                className={cn("p-2 font-medium", at > 0 && "text-right")}
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index} className="border-t">
              {row.map((value, at) =>
                at === 0 ? (
                  <th key={at} scope="row" className="p-2 font-normal">
                    {value}
                  </th>
                ) : (
                  <td key={at} className="p-2 text-right tabular-nums">
                    {value}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
