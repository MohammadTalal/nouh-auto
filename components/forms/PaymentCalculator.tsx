"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { calculatePayments } from "@/lib/finance/payment";
import { cn } from "@/lib/utils";

type Props = {
  defaults: {
    priceCents: number;
    taxRateBps: number;
    annualRateBps: number;
    termMonths: number;
  };
  // "stacked" puts the results under the fields (used in the popup)
  layout?: "side" | "stacked";
};

const money = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
});

// "1,250.50" or "$1250" to a number; anything else counts as zero
const toNumber = (text: string) => {
  const value = Number(text.replace(/[^\d.]/g, ""));
  return Number.isFinite(value) ? value : 0;
};
const toCents = (text: string) => Math.round(toNumber(text) * 100);
const toBps = (text: string) => Math.round(toNumber(text) * 100);

type Row = {
  name: string;
  label: string;
  value: string;
  set: (value: string) => void;
  max: number;
  step: number;
};

export function PaymentCalculator({ defaults, layout = "side" }: Props) {
  const [price, setPrice] = useState(String(defaults.priceCents / 100 || ""));
  const [tradeIn, setTradeIn] = useState("");
  const [loanOwed, setLoanOwed] = useState("");
  const [down, setDown] = useState("");
  const [term, setTerm] = useState(String(defaults.termMonths));
  const [tax, setTax] = useState(String(defaults.taxRateBps / 100));
  const [rate, setRate] = useState(String(defaults.annualRateBps / 100));

  // money sliders reach at least $100,000, or twice the car's price
  const moneyMax = Math.max(
    100_000,
    Math.ceil(defaults.priceCents / 1_000_000) * 20_000,
  );
  const termMonths = Math.min(120, Math.max(0, Math.round(toNumber(term))));

  const result = calculatePayments({
    priceCents: toCents(price),
    tradeInCents: toCents(tradeIn),
    loanOwedCents: toCents(loanOwed),
    downPaymentCents: toCents(down),
    termMonths,
    taxRateBps: Math.min(3000, toBps(tax)),
    annualRateBps: Math.min(5000, toBps(rate)),
  });

  const moneyRows: Row[] = [
    {
      name: "price",
      label: "Car price ($)",
      value: price,
      set: setPrice,
      max: moneyMax,
      step: 100,
    },
    {
      name: "trade",
      label: "Trade-in value ($)",
      value: tradeIn,
      set: setTradeIn,
      max: moneyMax,
      step: 100,
    },
    {
      name: "owed",
      label: "Owed on your trade-in ($)",
      value: loanOwed,
      set: setLoanOwed,
      max: moneyMax,
      step: 100,
    },
    {
      name: "down",
      label: "Down payment ($)",
      value: down,
      set: setDown,
      max: moneyMax,
      step: 100,
    },
    {
      name: "term",
      label: "Term (months)",
      value: term,
      set: setTerm,
      max: 120,
      step: 6,
    },
  ];
  const rateRows: Row[] = [
    {
      name: "tax",
      label: "Tax (%)",
      value: tax,
      set: setTax,
      max: 30,
      step: 0.25,
    },
    {
      name: "rate",
      label: "Interest rate (%)",
      value: rate,
      set: setRate,
      max: 30,
      step: 0.25,
    },
  ];

  const row = ({ name, label, value, set, max, step }: Row) => (
    <div
      key={name}
      className="grid grid-cols-[1fr_7.5rem] items-center gap-x-4 gap-y-1 sm:grid-cols-[10rem_1fr_7.5rem]"
    >
      <Label htmlFor={`calc-${name}`} className="col-span-2 sm:col-span-1">
        {label}
      </Label>
      <Slider
        thumbLabel={`Adjust ${label.replace(/ \(.*\)$/, "").toLowerCase()}`}
        min={0}
        max={max}
        step={step}
        // a one-item list: the shadcn slider draws two thumbs for a bare number
        value={[Math.min(max, toNumber(value))]}
        onValueChange={(next) =>
          set(String(Array.isArray(next) ? next[0] : next))
        }
        className="py-3"
      />
      <Input
        id={`calc-${name}`}
        inputMode="decimal"
        value={value}
        onChange={(event) => set(event.target.value)}
        className="h-11"
      />
    </div>
  );

  return (
    <div
      className={cn(
        "grid gap-6",
        layout === "side" && "md:grid-cols-[3fr_2fr]",
      )}
    >
      <div className="flex flex-col gap-3">
        {moneyRows.map(row)}
        <hr />
        {rateRows.map(row)}
      </div>

      <div
        aria-live="polite"
        className="flex flex-col gap-3 self-start rounded-lg border bg-muted p-5"
      >
        <dl className="flex flex-col gap-2">
          {(
            [
              ["Bi-weekly", result.biweeklyCents],
              ["Weekly", result.weeklyCents],
              ["Monthly", result.monthlyCents],
            ] as const
          ).map(([label, cents], index) => (
            <div key={label} className="flex items-baseline justify-between">
              <dt>{label}</dt>
              <dd
                className={index === 0 ? "text-3xl font-semibold" : "text-lg"}
                data-testid={`pay-${label.toLowerCase()}`}
              >
                {money.format(cents / 100)}
              </dd>
            </div>
          ))}
          <div className="flex justify-between gap-4 border-t pt-2 text-sm">
            <dt>Amount financed, with tax</dt>
            <dd data-testid="pay-financed">
              {money.format(result.financedCents / 100)}
            </dd>
          </div>
        </dl>
        <p className="text-sm text-muted-foreground">
          Estimate only. Not an offer of credit. Ask us for exact terms.
        </p>
      </div>
    </div>
  );
}
