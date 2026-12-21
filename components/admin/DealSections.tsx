"use client";

import { Plus, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  FREQUENCIES,
  FREQUENCY_LABEL,
  type Frequency,
} from "@/lib/finance/deal";
import { contractMoney, ratePercent, saleTotals } from "@/lib/finance/sale";
import { cn } from "@/lib/utils";
import { dealPlan, financeCalculated, tradeShown } from "@/lib/sales/deal-plan";
import { saleAmounts, type SaleDetails } from "@/lib/validation/sale";

// The trade-in, terms of settlement, financing and breakdown of a deal
// (SPEC 29), shared by Create deal and the deal page.

export type TextKey = {
  [K in keyof SaleDetails]-?: SaleDetails[K] extends string ? K : never;
}[keyof SaleDetails];
type FlagKey = {
  [K in keyof SaleDetails]-?: SaleDetails[K] extends boolean | undefined
    ? K
    : never;
}[keyof SaleDetails];

export type SetDetail = <K extends keyof SaleDetails>(
  key: K,
  value: SaleDetails[K],
) => void;

type Fields = { values: SaleDetails; set: SetDetail };

export const boxClass = "flex flex-col gap-4 rounded-lg border p-4";
export const gridClass = "grid gap-4 sm:grid-cols-2 lg:grid-cols-3";
const selectClass =
  "h-11 rounded-lg border border-input bg-background px-3 text-sm";

export function TextField({
  values,
  set,
  name,
  label,
  type = "text",
  money = false,
  readOnly = false,
  wide = false,
}: Fields & {
  name: TextKey;
  label: string;
  type?: string;
  money?: boolean;
  readOnly?: boolean;
  wide?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-1.5",
        wide && "sm:col-span-2 lg:col-span-3",
      )}
    >
      <Label htmlFor={`sale-${name}`}>{label}</Label>
      <Input
        id={`sale-${name}`}
        type={type}
        inputMode={money ? "decimal" : undefined}
        placeholder={money ? "0.00" : undefined}
        autoComplete="off"
        readOnly={readOnly}
        value={values[name]}
        onChange={(event) => set(name, event.target.value)}
        className={cn("h-11", readOnly && "bg-muted")}
      />
    </div>
  );
}

export function Check({
  values,
  set,
  name,
  label,
  checked,
}: Fields & { name: FlagKey; label: string; checked?: boolean }) {
  return (
    <label className="flex min-h-11 items-center gap-3 text-sm">
      <input
        type="checkbox"
        className="size-5 shrink-0"
        checked={checked ?? values[name] === true}
        onChange={(event) => set(name, event.target.checked)}
      />
      {label}
    </label>
  );
}

export function YesNo({
  values,
  set,
  name,
  legend,
}: Fields & { name: "incentive" | "asIs"; legend: string }) {
  return (
    <fieldset className="flex flex-col gap-1 text-sm">
      <legend className="font-medium">{legend}</legend>
      <div className="flex gap-6">
        {[true, false].map((choice) => (
          <label
            key={String(choice)}
            className="flex min-h-11 items-center gap-2"
          >
            <input
              type="radio"
              className="size-5"
              name={`sale-${name}`}
              checked={values[name] === choice}
              onChange={() => set(name, choice)}
            />
            {choice ? "Yes" : "No"}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Unit({
  values,
  set,
  name,
  legend,
}: Fields & { name: "odometerUnit" | "tradeUnit"; legend: string }) {
  return (
    <fieldset className="flex min-h-11 items-center gap-4 text-sm">
      <legend className="sr-only">{legend}</legend>
      {(["km", "mi"] as const).map((choice) => (
        <label key={choice} className="flex min-h-11 items-center gap-2">
          <input
            type="radio"
            className="size-5"
            name={`sale-${name}`}
            checked={values[name] === choice}
            onChange={() => set(name, choice)}
          />
          {choice === "km" ? "Kms" : "Miles"}
        </label>
      ))}
    </fieldset>
  );
}

// "Deal has trade-in", then the traded car and its money when ticked
export function TradeInSection({ values, set }: Fields) {
  const shown = tradeShown(values);
  const field = (name: TextKey, label: string, money = false) => (
    <TextField
      values={values}
      set={set}
      name={name}
      label={label}
      money={money}
    />
  );
  return (
    <section className={boxClass} aria-label="Trade-in">
      <h2 className="font-medium">Trade-in</h2>
      <Check
        values={values}
        set={set}
        name="hasTradeIn"
        label="Deal has trade-in"
        checked={shown}
      />
      {shown && (
        <>
          <div className={gridClass}>
            {field("tradeYear", "Year")}
            {field("tradeMake", "Make")}
            {field("tradeModel", "Model")}
            {field("tradeTrim", "Trim")}
            {field("tradeColour", "Colour")}
            {field("tradeVin", "VIN #")}
            {field("tradeDistance", "Trade-in distance travelled")}
            <Unit
              values={values}
              set={set}
              name="tradeUnit"
              legend="Trade-in distance in"
            />
          </div>
          <div className={gridClass}>
            {field("tradeInAllowance", "Trade-in value (allowance)", true)}
            {field("tradeOwingTo", "Owing to")}
            {field("tradeLien", "Estimated amount of lien", true)}
            {field("payoutLien", "Payout lien on trade-in", true)}
          </div>
        </>
      )}
    </section>
  );
}

// the amounts that make up the price: the contract's price lines
export function SettlementSection({ values, set }: Fields) {
  const field = (name: TextKey, label: string) => (
    <TextField values={values} set={set} name={name} label={label} money />
  );
  return (
    <section className={boxClass} aria-label="Terms of settlement">
      <h2 className="font-medium">Terms of settlement</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {field("sellingPrice", "Selling price")}
        {field("extendedWarranty", "Extended warranty")}
      </div>
      <ExtraLines values={values} set={set} />
      <div className="grid gap-4 sm:grid-cols-2">
        {field("licenceFee", "Licence fee")}
        {field("gasoline", "Gasoline")}
        {field("lienRegistrationFee", "Lien registration fee")}
        {field("deposit", "Deposit")}
        {field("insurance", "Insurance")}
      </div>
    </section>
  );
}

const used = (line: { label: string; amount: string }) =>
  line.label.trim() !== "" || line.amount.trim() !== "";

// fees and accessories, added one at a time; the contract has room for six
function ExtraLines({ values, set }: Fields) {
  const lines = values.extraLines;
  // the lines in use, up to the last one that has something in it
  const [shown, setShown] = useState(() =>
    lines.reduce((last, line, index) => (used(line) ? index + 1 : last), 0),
  );
  const change = (index: number, part: "label" | "amount", value: string) =>
    set(
      "extraLines",
      lines.map((item, at) =>
        at === index ? { ...item, [part]: value } : item,
      ),
    );
  // removes one line; the ones below move up
  const remove = (index: number) => {
    set("extraLines", [
      ...lines.filter((_, at) => at !== index),
      { label: "", amount: "" },
    ]);
    setShown((count) => count - 1);
  };

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-medium">Fees and accessories</legend>
      {lines.slice(0, shown).map((line, index) => (
        <div key={index} className="grid grid-cols-[1fr_8rem_2.75rem] gap-2">
          <Input
            aria-label={`Extra line ${index + 1}`}
            placeholder="What it is, like Admin fee"
            autoComplete="off"
            value={line.label}
            onChange={(event) => change(index, "label", event.target.value)}
            className="h-11"
          />
          <Input
            aria-label={`Extra line ${index + 1} amount`}
            inputMode="decimal"
            placeholder="0.00"
            autoComplete="off"
            value={line.amount}
            onChange={(event) => change(index, "amount", event.target.value)}
            className="h-11"
          />
          <Button
            type="button"
            variant="ghost"
            className="size-11"
            aria-label={`Remove extra line ${index + 1}`}
            onClick={() => remove(index)}
          >
            <X aria-hidden className="size-4" />
          </Button>
        </div>
      ))}
      {shown < lines.length ? (
        <Button
          type="button"
          variant="outline"
          className="h-11 gap-2 self-start px-4"
          onClick={() => setShown((count) => count + 1)}
        >
          <Plus aria-hidden className="size-4" />
          Add a fee or accessory
        </Button>
      ) : (
        <p className="text-sm text-muted-foreground">
          The contract has room for {lines.length} lines.
        </p>
      )}
    </fieldset>
  );
}

// the payment calculator: worked out from the total balance due, unless overridden
export function FinanceSection({
  values,
  set,
  taxRateBps,
}: Fields & { taxRateBps: number }) {
  const calculated = financeCalculated(values);
  const plan = dealPlan(values, taxRateBps);
  const totals = saleTotals(saleAmounts(values, taxRateBps));
  const field = (
    name: TextKey,
    label: string,
    money = false,
    type = "text",
  ) => (
    <TextField
      values={values}
      set={set}
      name={name}
      label={label}
      money={money}
      type={type}
    />
  );
  const shownMoney = (cents: number | undefined, typed: TextKey) =>
    calculated
      ? cents === undefined
        ? ""
        : contractMoney(cents)
      : values[typed];
  const result = (name: TextKey, label: string, cents: number | undefined) => (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={`sale-${name}`}>{label}</Label>
      <Input
        id={`sale-${name}`}
        inputMode="decimal"
        placeholder="0.00"
        autoComplete="off"
        readOnly={calculated}
        value={shownMoney(cents, name)}
        onChange={(event) => set(name, event.target.value)}
        className={cn("h-11", calculated && "bg-muted")}
      />
    </div>
  );

  return (
    <section className={boxClass} aria-label="Financing">
      <h2 className="font-medium">Financing</h2>
      <div className={gridClass}>
        {field("lender", "Lien holder (lending institution)")}
        {field("interestRate", "Interest rate (%)")}
        <fieldset className="flex flex-col gap-1.5 text-sm">
          <legend className="mb-1.5 font-medium">Interest type</legend>
          <div className="flex gap-4">
            {(["fixed", "variable"] as const).map((choice) => (
              <label key={choice} className="flex min-h-11 items-center gap-2">
                <input
                  type="radio"
                  className="size-5"
                  name="sale-rateType"
                  checked={values.rateType === choice}
                  onChange={() => set("rateType", choice)}
                />
                {choice === "fixed" ? "Fixed" : "Variable rate"}
              </label>
            ))}
          </div>
        </fieldset>
        {field("financeTermMonths", "Term (months)")}
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="sale-financeFrequency">Frequency</Label>
          <select
            id="sale-financeFrequency"
            className={selectClass}
            value={values.financeFrequency}
            onChange={(event) =>
              set("financeFrequency", event.target.value as Frequency)
            }
          >
            {FREQUENCIES.map((frequency) => (
              <option key={frequency} value={frequency}>
                {FREQUENCY_LABEL[frequency]}
              </option>
            ))}
          </select>
        </div>
        {field("paymentStartDate", "First payment date", false, "date")}
      </div>
      <Check
        values={values}
        set={set}
        name="financeOverride"
        label="Override finance calculation (type the amounts yourself)"
      />
      <div className={gridClass}>
        {result(
          "netAmountFinanced",
          "Amount financed",
          totals.totalBalanceDueCents,
        )}
        {result("interestAmount", "Interest amount", plan?.interestCents)}
        {result(
          "monthlyPayments",
          `Payment (${FREQUENCY_LABEL[values.financeFrequency].toLowerCase()})`,
          plan?.paymentCents,
        )}
        {result("totalPayment", "Total of payments", plan?.totalCents)}
        {field("costOfBorrowing", "Cost of borrowing (%)")}
      </div>
      <p className="text-sm text-muted-foreground">
        {calculated
          ? plan
            ? `${plan.count} payments, worked out from the total balance due.`
            : "Enter the interest rate as a number, like 7.99."
          : "Enter a term to work out the payment, or type the amounts."}
      </p>
      <YesNo
        values={values}
        set={set}
        name="incentive"
        legend="Will the dealer or salesperson receive any incentive for the financing of this vehicle?"
      />
    </section>
  );
}

// every line of the price, worked out as staff type
export function BreakdownSection({
  values,
  taxRateBps,
  finance,
}: {
  values: SaleDetails;
  taxRateBps: number;
  finance: boolean;
}) {
  const totals = saleTotals(saleAmounts(values, taxRateBps));
  const amounts = saleAmounts(values, taxRateBps);
  const plan = dealPlan(values, taxRateBps);
  const rate = ratePercent(taxRateBps);
  const line = (
    label: string,
    cents: number,
    kind: "add" | "less" | "total" = "add",
  ) => (
    <div
      key={label}
      className={cn(
        "flex justify-between gap-4 text-sm",
        kind === "total" && "border-t pt-2 font-semibold",
      )}
    >
      <span>
        {kind === "less" ? "Less: " : ""}
        {label}
      </span>
      <span className="tabular-nums">
        {kind === "less" && cents > 0 ? "-" : ""}
        {contractMoney(cents)}
      </span>
    </div>
  );
  return (
    <section className={boxClass} aria-label="Deal breakdown">
      <h2 className="font-medium">Deal breakdown</h2>
      <div
        className="flex flex-col gap-2 rounded-lg bg-muted p-4"
        aria-live="polite"
        data-testid="sale-totals"
      >
        {line("Selling price", amounts.sellingPriceCents)}
        {amounts.extendedWarrantyCents > 0 &&
          line("Extended warranty", amounts.extendedWarrantyCents)}
        {amounts.extraLines
          .filter((extra) => extra.amountCents !== 0)
          .map((extra, index) =>
            line(extra.label || `Extra line ${index + 1}`, extra.amountCents),
          )}
        {line("Sub-total", totals.subTotal1Cents, "total")}
        {line("Trade-in allowance", amounts.tradeInAllowanceCents, "less")}
        {line("Net difference", totals.netDifferenceCents)}
        {line(`Tax on net difference (${rate}%)`, totals.taxCents)}
        {line("Licence fee", amounts.licenceFeeCents)}
        {line("Gasoline", amounts.gasolineCents)}
        {line("Payout lien on trade-in", amounts.payoutLienCents)}
        {line("Sub-total after tax and fees", totals.subTotal2Cents, "total")}
        {line("Deposit", amounts.depositCents, "less")}
        {line("Insurance", amounts.insuranceCents)}
        {line(`Tax on insurance (${rate}%)`, totals.insuranceTaxCents)}
        {line("Lien registration fee", amounts.lienRegistrationFeeCents)}
        {line("Total balance due", totals.totalBalanceDueCents, "total")}
        {finance && plan && (
          <>
            {line("Interest amount", plan.interestCents)}
            {line("Total of payments", plan.totalCents, "total")}
            {line(
              `${FREQUENCY_LABEL[values.financeFrequency]} payment × ${plan.count}`,
              plan.paymentCents,
            )}
          </>
        )}
      </div>
    </section>
  );
}
