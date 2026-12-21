"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { calculatePayments } from "@/lib/finance/payment";

type Props = {
  defaults: {
    priceCents: number;
    taxRateBps: number;
    annualRateBps: number;
    termMonths: number;
  };
};

const TERMS = [12, 24, 36, 48, 60, 72, 84, 96];
const money = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
});

// "1,250.50" or "$1250" to integer cents; anything else counts as zero
const toCents = (text: string) => {
  const value = Number(text.replace(/[^\d.]/g, ""));
  return Number.isFinite(value) ? Math.round(value * 100) : 0;
};

export function PaymentCalculator({ defaults }: Props) {
  const [price, setPrice] = useState(String(defaults.priceCents / 100 || ""));
  const [tradeIn, setTradeIn] = useState("");
  const [loanOwed, setLoanOwed] = useState("");
  const [down, setDown] = useState("");
  const [rate, setRate] = useState(String(defaults.annualRateBps / 100));
  const [term, setTerm] = useState(defaults.termMonths);

  const terms = TERMS.includes(defaults.termMonths)
    ? TERMS
    : [...TERMS, defaults.termMonths].sort((a, b) => a - b);
  const result = calculatePayments({
    priceCents: toCents(price),
    tradeInCents: toCents(tradeIn),
    loanOwedCents: toCents(loanOwed),
    downPaymentCents: toCents(down),
    termMonths: term,
    taxRateBps: defaults.taxRateBps,
    annualRateBps: Math.min(5000, toCents(rate)),
  });

  const field = (
    name: string,
    label: string,
    value: string,
    onChange: (value: string) => void,
  ) => (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={`calc-${name}`}>{label}</Label>
      <Input
        id={`calc-${name}`}
        inputMode="decimal"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-11"
      />
    </div>
  );

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="grid content-start gap-4 sm:grid-cols-2">
        {field("price", "Car price ($)", price, setPrice)}
        {field("down", "Down payment ($)", down, setDown)}
        {field("trade", "Trade-in value ($)", tradeIn, setTradeIn)}
        {field("owed", "Owed on your trade-in ($)", loanOwed, setLoanOwed)}
        {field("rate", "Interest rate (%)", rate, setRate)}
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="calc-term">Term</Label>
          <select
            id="calc-term"
            value={term}
            onChange={(event) => setTerm(Number(event.target.value))}
            className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm"
          >
            {terms.map((months) => (
              <option key={months} value={months}>
                {months} months
              </option>
            ))}
          </select>
        </div>
      </div>

      <div
        aria-live="polite"
        className="flex flex-col gap-3 rounded-lg border bg-muted p-5"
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
          <div className="flex justify-between border-t pt-2 text-sm">
            <dt>Amount financed, with {defaults.taxRateBps / 100}% tax</dt>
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
