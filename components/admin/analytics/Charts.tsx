"use client";

import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

// The charts of the Analytics page (SPEC 25). The same numbers are also in a
// table under each chart, for screen readers and the CSV download.

export function SalesChart({
  rows,
}: {
  rows: Array<{ label: string; sold: number; revenue: number }>;
}) {
  const config = {
    sold: { label: "Cars sold", color: "var(--chart-red)" },
    revenue: { label: "Revenue ($)", color: "var(--chart-purple)" },
  } satisfies ChartConfig;
  return (
    <ChartContainer config={config} className="h-64 w-full" aria-hidden>
      <BarChart data={rows} margin={{ left: 0, right: 0 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} />
        <YAxis
          yAxisId="sold"
          allowDecimals={false}
          tickLine={false}
          axisLine={false}
          width={32}
        />
        <YAxis
          yAxisId="revenue"
          orientation="right"
          tickLine={false}
          axisLine={false}
          width={56}
          tickFormatter={(value: number) =>
            value >= 1000 ? `${Math.round(value / 1000)}k` : String(value)
          }
        />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar
          yAxisId="sold"
          dataKey="sold"
          fill="var(--color-sold)"
          radius={4}
          isAnimationActive={false}
        />
        <Bar
          yAxisId="revenue"
          dataKey="revenue"
          fill="var(--color-revenue)"
          radius={4}
          isAnimationActive={false}
        />
      </BarChart>
    </ChartContainer>
  );
}

export function StackedChart({
  rows,
  series,
}: {
  rows: Array<Record<string, string | number>>;
  series: Array<{ key: string; label: string; color: string }>;
}) {
  const config = Object.fromEntries(
    series.map(({ key, label, color }) => [key, { label, color }]),
  ) satisfies ChartConfig;
  return (
    <ChartContainer config={config} className="h-64 w-full" aria-hidden>
      <BarChart data={rows}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} />
        <YAxis
          allowDecimals={false}
          tickLine={false}
          axisLine={false}
          width={32}
        />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        {series.map(({ key }, at) => (
          <Bar
            key={key}
            dataKey={key}
            stackId="all"
            fill={`var(--color-${key})`}
            radius={at === series.length - 1 ? [4, 4, 0, 0] : 0}
            isAnimationActive={false}
          />
        ))}
      </BarChart>
    </ChartContainer>
  );
}

// one bar per group, each in its own colour (car statuses, body types)
export function GroupChart({
  rows,
}: {
  rows: Array<{ label: string; count: number; color: string }>;
}) {
  const config = {
    count: { label: "Cars", color: "var(--chart-blue)" },
  } satisfies ChartConfig;
  return (
    <ChartContainer config={config} className="h-56 w-full" aria-hidden>
      <BarChart data={rows}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} />
        <YAxis
          allowDecimals={false}
          tickLine={false}
          axisLine={false}
          width={32}
        />
        <ChartTooltip content={<ChartTooltipContent hideIndicator />} />
        <Bar dataKey="count" radius={4} isAnimationActive={false}>
          {rows.map((row) => (
            <Cell key={row.label} fill={row.color} />
          ))}
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}
