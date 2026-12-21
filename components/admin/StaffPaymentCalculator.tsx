"use client";

import { Calculator } from "lucide-react";
import { useRef, useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { calculateStaffPayments } from "@/lib/finance/payment";
import { cn } from "@/lib/utils";

type Props = {
  // the dealer's settings the calculator starts from
  defaults: { taxRateBps: number; annualRateBps: number; termMonths: number };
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
// dollars to cents and percent to basis points are both times 100
const hundredths = (text: string) => Math.round(toNumber(text) * 100);

type Row = {
  name: string;
  label: string;
  value: string;
  set: (value: string) => void;
  max: number;
  step: number;
};

// the staff payment calculator (SPEC 15): a button in the admin menu opens it in a popup
export function StaffPaymentCalculator({ defaults }: Props) {
  // the popup is placed inside the admin frame, so it keeps the admin's light or dark
  const shell = useRef<HTMLElement | null>(null);

  const [price, setPrice] = useState("");
  const [fees, setFees] = useState("");
  const [tradeIn, setTradeIn] = useState("");
  const [lien, setLien] = useState("");
  const [down, setDown] = useState("");
  const [term, setTerm] = useState(String(defaults.termMonths));
  const [tax1, setTax1] = useState(String(defaults.taxRateBps / 100));
  const [tax2, setTax2] = useState("");
  const [rate, setRate] = useState(String(defaults.annualRateBps / 100));

  const result = calculateStaffPayments({
    priceCents: hundredths(price),
    feesCents: hundredths(fees),
    tradeInCents: hundredths(tradeIn),
    loanOwedCents: hundredths(lien),
    downPaymentCents: hundredths(down),
    termMonths: Math.min(120, Math.round(toNumber(term))),
    tax1Bps: Math.min(3000, hundredths(tax1)),
    tax2Bps: Math.min(3000, hundredths(tax2)),
    annualRateBps: Math.min(5000, hundredths(rate)),
  });

  const groups: Row[][] = [
    [
      {
        name: "price",
        label: "Vehicle price ($)",
        value: price,
        set: setPrice,
        max: 200_000,
        step: 100,
      },
      {
        name: "fees",
        label: "Additional fees ($)",
        value: fees,
        set: setFees,
        max: 20_000,
        step: 50,
      },
      {
        name: "trade",
        label: "Trade-in value ($)",
        value: tradeIn,
        set: setTradeIn,
        max: 200_000,
        step: 100,
      },
      {
        name: "lien",
        label: "Lien value ($)",
        value: lien,
        set: setLien,
        max: 200_000,
        step: 100,
      },
      {
        name: "down",
        label: "Down payment ($)",
        value: down,
        set: setDown,
        max: 200_000,
        step: 100,
      },
      {
        name: "term",
        label: "Duration (months)",
        value: term,
        set: setTerm,
        max: 120,
        step: 6,
      },
    ],
    [
      {
        name: "tax1",
        label: "Tax 1 (%)",
        value: tax1,
        set: setTax1,
        max: 30,
        step: 0.25,
      },
      {
        name: "tax2",
        label: "Tax 2 (%)",
        value: tax2,
        set: setTax2,
        max: 30,
        step: 0.25,
      },
    ],
    [
      {
        name: "rate",
        label: "Interest rate (%)",
        value: rate,
        set: setRate,
        max: 30,
        step: 0.25,
      },
    ],
  ];

  const row = ({ name, label, value, set, max, step }: Row) => (
    <div
      key={name}
      className="grid grid-cols-[1fr_7.5rem] items-center gap-x-4 gap-y-1 sm:grid-cols-[9.5rem_1fr_7.5rem]"
    >
      <Label
        htmlFor={`staff-calc-${name}`}
        className="col-span-2 sm:col-span-1"
      >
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
        id={`staff-calc-${name}`}
        inputMode="decimal"
        value={value}
        onChange={(event) => set(event.target.value)}
        className="h-11"
      />
    </div>
  );

  return (
    <Dialog>
      <span
        className="contents"
        ref={(element) => {
          shell.current =
            element?.closest<HTMLElement>("[data-admin-shell]") ?? null;
        }}
      >
        {/* only the icon on phones, where the menu is one row */}
        <DialogTrigger className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-md px-2 text-sm underline md:justify-start">
          <Calculator aria-hidden className="size-4" />
          <span className="max-md:sr-only">Payment calculator</span>
        </DialogTrigger>
      </span>
      <DialogContent
        container={shell}
        className="max-h-[calc(100dvh-2rem)] gap-5 overflow-y-auto p-5 sm:max-w-4xl"
      >
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">
            Payment calculator
          </DialogTitle>
        </DialogHeader>

        <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
          <div className="flex flex-col gap-3">
            {groups.map((rows, index) => (
              <div key={index} className="flex flex-col gap-3">
                {index > 0 && <hr />}
                {rows.map(row)}
              </div>
            ))}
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
                <div
                  key={label}
                  className="flex items-baseline justify-between"
                >
                  <dt>{label}</dt>
                  <dd
                    className={
                      index === 0 ? "text-3xl font-semibold" : "text-lg"
                    }
                    data-testid={`staff-pay-${label.toLowerCase()}`}
                  >
                    {money.format(cents / 100)}
                  </dd>
                </div>
              ))}
              <div className="flex justify-between gap-4 border-t pt-2 text-sm">
                <dt>Amount financed, with tax</dt>
                <dd data-testid="staff-pay-financed">
                  {money.format(result.financedCents / 100)}
                </dd>
              </div>
            </dl>
            <p className="text-sm text-muted-foreground">
              Estimate only. Not an offer of credit.
            </p>
          </div>
        </div>

        <DialogFooter className="-mx-5 -mb-5">
          <DialogClose
            className={cn(buttonVariants({ variant: "outline" }), "h-11 px-5")}
          >
            Close
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
