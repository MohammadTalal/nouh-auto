"use client";

import { FileCheck2 } from "lucide-react";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ActionResult } from "@/lib/action-result";
import { contractDate } from "@/lib/dates";
import { contractMoney, ratePercent, saleTotals } from "@/lib/finance/sale";
import type { ContractParties } from "@/lib/sales/contract";
import {
  saleAmounts,
  saleSchema,
  type SaleDetails,
} from "@/lib/validation/sale";

type TextKey = {
  [K in keyof SaleDetails]: SaleDetails[K] extends string ? K : never;
}[keyof SaleDetails];
type FlagKey = {
  [K in keyof SaleDetails]: SaleDetails[K] extends boolean ? K : never;
}[keyof SaleDetails];

type Manager = { name: string; registrationNumber: string };

type Props = {
  saleId: string;
  customerId: string;
  parties: ContractParties;
  initial: SaleDetails;
  // the dealer's users with a name, for the manager picker
  managers: Manager[];
  save: (saleId: string, values: SaleDetails) => Promise<ActionResult>;
  remove: (saleId: string) => Promise<ActionResult>;
  finalize: (
    saleId: string,
    values: SaleDetails,
    markSold: boolean,
  ) => Promise<ActionResult<{ carNotMarked: boolean }>>;
};

const boxClass = "flex flex-col gap-4 rounded-lg border p-4";
const gridClass = "grid gap-4 sm:grid-cols-2 lg:grid-cols-3";

function ReadOnly({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="min-h-5 font-medium break-words">{value || "—"}</span>
    </div>
  );
}

// The sale form: the sections of the contract's first page, in its order (SPEC 24.5)
export function SaleForm({
  saleId,
  customerId,
  parties,
  initial,
  managers,
  save,
  remove,
  finalize,
}: Props) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState<{ text: string; bad: boolean } | null>(
    null,
  );
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [finalizing, setFinalizing] = useState(false);
  const [markSold, setMarkSold] = useState(true);
  const [pending, startTransition] = useTransition();
  const { dealer, purchaser, vehicle, taxRateBps } = parties;
  const totals = saleTotals(saleAmounts(values, taxRateBps));

  const set = <K extends keyof SaleDetails>(key: K, value: SaleDetails[K]) => {
    setDirty(true);
    setMessage(null);
    setValues((current) => ({ ...current, [key]: value }));
  };

  const text = (
    name: TextKey,
    label: string,
    options: { type?: string; money?: boolean; wide?: boolean } = {},
  ) => (
    <div
      className={
        options.wide
          ? "flex flex-col gap-1.5 sm:col-span-2 lg:col-span-3"
          : "flex flex-col gap-1.5"
      }
    >
      <Label htmlFor={`sale-${name}`}>{label}</Label>
      <Input
        id={`sale-${name}`}
        type={options.type ?? "text"}
        inputMode={options.money ? "decimal" : undefined}
        placeholder={options.money ? "0.00" : undefined}
        autoComplete="off"
        value={values[name]}
        onChange={(event) => set(name, event.target.value)}
        className="h-11"
      />
    </div>
  );

  const area = (name: TextKey, label: string, rows = 3) => (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={`sale-${name}`}>{label}</Label>
      <textarea
        id={`sale-${name}`}
        rows={rows}
        value={values[name]}
        onChange={(event) => set(name, event.target.value)}
        className="w-full rounded-lg border border-input bg-background p-3 text-sm"
      />
    </div>
  );

  const flag = (name: FlagKey, label: string) => (
    <label className="flex min-h-11 items-center gap-3 text-sm">
      <input
        type="checkbox"
        className="size-5 shrink-0"
        checked={values[name]}
        onChange={(event) => set(name, event.target.checked)}
      />
      {label}
    </label>
  );

  const unit = (name: "odometerUnit" | "tradeUnit", legend: string) => (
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

  const yesNo = (name: FlagKey, legend: string) => (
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

  const result = (label: string, cents: number | null, strong = false) => (
    <div
      className={
        strong
          ? "flex justify-between gap-4 border-t pt-2 font-semibold"
          : "flex justify-between gap-4 text-sm"
      }
    >
      <span>{label}</span>
      <span className="tabular-nums">
        {cents === null ? "—" : contractMoney(cents)}
      </span>
    </div>
  );

  // saves the draft; true when it worked
  const saveNow = async (): Promise<boolean> => {
    const parsed = saleSchema.safeParse(values);
    if (!parsed.success) {
      setMessage({ text: parsed.error.issues[0].message, bad: true });
      return false;
    }
    const outcome = await save(saleId, parsed.data);
    if (!outcome.ok) {
      setMessage({ text: outcome.error, bad: true });
      return false;
    }
    setDirty(false);
    return true;
  };

  const submit = () =>
    startTransition(async () => {
      if (await saveNow()) {
        setMessage({ text: "Draft saved.", bad: false });
        router.refresh();
      }
    });

  const finalizeNow = () => {
    const parsed = saleSchema.safeParse(values);
    if (!parsed.success) {
      setFinalizing(false);
      return setMessage({ text: parsed.error.issues[0].message, bad: true });
    }
    startTransition(async () => {
      const outcome = await finalize(saleId, parsed.data, markSold);
      if (!outcome.ok) {
        setFinalizing(false);
        return setMessage({ text: outcome.error, bad: true });
      }
      setDirty(false);
      router.push(
        `/admin/sales/${saleId}${outcome.data?.carNotMarked ? "?car=not-marked" : ""}`,
      );
      router.refresh();
    });
  };

  const deleteDraft = () =>
    startTransition(async () => {
      const outcome = await remove(saleId);
      if (!outcome.ok) return setMessage({ text: outcome.error, bad: true });
      router.push(`/admin/customers/${customerId}`);
      router.refresh();
    });

  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <section className={boxClass}>
        <h2 className="font-medium">Dealer</h2>
        <div className={gridClass}>
          <ReadOnly label="Name" value={dealer.name} />
          <ReadOnly
            label="Address"
            value={[
              dealer.addressLine,
              dealer.city,
              dealer.province,
              dealer.postalCode,
            ]
              .filter(Boolean)
              .join(", ")}
          />
          <ReadOnly label="Phone" value={dealer.phone} />
          <ReadOnly label="Fax" value={dealer.fax} />
          <ReadOnly label="Tax ID / HST #" value={dealer.taxId} />
          <ReadOnly label="Dealer #" value={dealer.registrationNumber} />
        </div>
        <p className="text-sm text-muted-foreground">
          These come from Settings, Profile.
        </p>
        <div className={gridClass}>
          {text("saleDate", "Date", { type: "date" })}
        </div>
      </section>

      <section className={boxClass}>
        <h2 className="font-medium">Purchaser</h2>
        <div className={gridClass}>
          <ReadOnly label="Full name" value={purchaser.name} />
          <ReadOnly label="Address" value={purchaser.addressLine} />
          <ReadOnly label="City" value={purchaser.city} />
          <ReadOnly label="Province" value={purchaser.province} />
          <ReadOnly label="Postal code" value={purchaser.postalCode} />
          <ReadOnly label="Phone" value={purchaser.phone} />
          <ReadOnly label="Email" value={purchaser.email} />
          <ReadOnly
            label="Driver's licence no."
            value={purchaser.licenceNumber}
          />
          <ReadOnly
            label="Licence expiry"
            value={contractDate(purchaser.licenceExpiry)}
          />
        </div>
        <p className="text-sm text-muted-foreground">
          To change these, edit the customer.
        </p>
        <div className={gridClass}>{text("purchaserFax", "Fax no.")}</div>
      </section>

      <section className={boxClass}>
        <h2 className="font-medium">Insurance</h2>
        <div className={gridClass}>
          {text("insuranceCompany", "Insurance company")}
          {text("insurancePolicy", "Policy no.")}
          {text("insuranceExpiry", "Expiry", { type: "date" })}
          {text("insuranceAgent", "Agent")}
          {text("insuranceAgentPhone", "Agent phone no.")}
        </div>
      </section>

      <section className={boxClass}>
        <h2 className="font-medium">Description of vehicle</h2>
        <div className={gridClass}>
          <ReadOnly label="Year" value={vehicle.year} />
          <ReadOnly label="Make" value={vehicle.make} />
          <ReadOnly label="Model" value={vehicle.model} />
          <ReadOnly label="Trim level" value={vehicle.trim} />
          <ReadOnly label="Colour" value={vehicle.colour} />
          <ReadOnly label="Stock #" value={vehicle.stockNumber} />
          <ReadOnly label="VIN #" value={vehicle.vin} />
        </div>
        <div className={gridClass}>
          {text("odometer", "Distance travelled")}
          {unit("odometerUnit", "Distance travelled in")}
          {text("deliveryDate", "Delivery date", { type: "date" })}
          {text("deliveryTime", "Delivery time", { type: "time" })}
        </div>
        <div className="flex flex-col">
          {flag(
            "odometerHigher",
            "The total distance the vehicle has been driven is believed to be higher",
          )}
          {flag(
            "odometerUnknown",
            "The total distance the vehicle has been driven is unknown and may be substantially higher than the reading shown on the odometer",
          )}
          {flag(
            "odometerHigherYes",
            "Beside the delivery date: the total distance is believed to be higher (prints YES when ticked, NO when not)",
          )}
        </div>
      </section>

      <section className={boxClass}>
        <h2 className="font-medium">Description of traded-in</h2>
        <div className={gridClass}>
          {text("tradeYear", "Year")}
          {text("tradeMake", "Make")}
          {text("tradeModel", "Model")}
          {text("tradeTrim", "Trim")}
          {text("tradeColour", "Colour")}
          {text("tradeVin", "VIN #")}
          {text("tradeDistance", "Trade-in distance travelled")}
          {unit("tradeUnit", "Trade-in distance in")}
          {text("tradeOwingTo", "Owing to")}
          {text("tradeLien", "Estimated amount of lien", { money: true })}
        </div>
      </section>

      <section className={boxClass}>
        <h2 className="font-medium">Warranty</h2>
        <div className={gridClass}>
          {text("warrantyCompany", "Company")}
          {text("warrantyPeriod", "Period")}
        </div>
        {area("warrantyExtended", "Extended warranty description", 2)}
        {area("warrantyDealer", "Dealer warranty description", 2)}
      </section>

      <section className={boxClass}>
        <h2 className="font-medium">Financing</h2>
        <div className={gridClass}>
          {text("monthlyPayments", "Monthly payments", { money: true })}
          {text("interestRate", "Interest rate (%)")}
          {text("paymentStartDate", "Payment start date", { type: "date" })}
          {text("totalPayment", "Total payment", { money: true })}
          {text("paymentsTerm", "Payments term")}
          {text("lender", "Lending institution")}
        </div>
        {yesNo(
          "incentive",
          "Will the dealer or salesperson receive any incentive for the financing of this vehicle?",
        )}
      </section>

      <section className={boxClass}>
        <h2 className="font-medium">Comments</h2>
        {area("comments", "Comments", 4)}
      </section>

      <section className={boxClass}>
        <h2 className="font-medium">Sales person and manager</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {text("salesPersonName", "Sales person name")}
          {text("salesPersonReg", "Sales person reg no.")}
        </div>
        {managers.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="sale-managerPick">Pick the manager</Label>
            <select
              id="sale-managerPick"
              className="h-11 rounded-lg border border-input bg-background px-3 text-sm"
              value=""
              onChange={(event) => {
                const picked = managers[Number(event.target.value)];
                if (!picked) return;
                setDirty(true);
                setMessage(null);
                setValues((current) => ({
                  ...current,
                  managerName: picked.name,
                  managerReg: picked.registrationNumber,
                }));
              }}
            >
              <option value="">Choose from your team…</option>
              {managers.map((manager, index) => (
                <option key={`${manager.name}-${index}`} value={index}>
                  {manager.name}
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          {text("managerName", "Manager's name")}
          {text("managerReg", "Manager's reg no.")}
        </div>
      </section>

      <section className={boxClass}>
        <h2 className="font-medium">Purchase price calculation</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {text("sellingPrice", "Selling price", { money: true })}
          {text("extendedWarranty", "Extended warranty", { money: true })}
        </div>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-medium">
            Extra lines (up to {values.extraLines.length})
          </legend>
          {values.extraLines.map((line, index) => {
            const change = (part: "label" | "amount", value: string) =>
              set(
                "extraLines",
                values.extraLines.map((item, at) =>
                  at === index ? { ...item, [part]: value } : item,
                ),
              );
            return (
              <div key={index} className="grid grid-cols-[1fr_8rem] gap-2">
                <Input
                  aria-label={`Extra line ${index + 1}`}
                  placeholder="What it is"
                  autoComplete="off"
                  value={line.label}
                  onChange={(event) => change("label", event.target.value)}
                  className="h-11"
                />
                <Input
                  aria-label={`Extra line ${index + 1} amount`}
                  inputMode="decimal"
                  placeholder="0.00"
                  autoComplete="off"
                  value={line.amount}
                  onChange={(event) => change("amount", event.target.value)}
                  className="h-11"
                />
              </div>
            );
          })}
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          {text("tradeInAllowance", "Less: trade-in allowance", {
            money: true,
          })}
          {text("licenceFee", "Licence fee", { money: true })}
          {text("gasoline", "Gasoline", { money: true })}
          {text("payoutLien", "Payout lien on trade-in", { money: true })}
          {text("deposit", "Deposit", { money: true })}
          {text("insurance", "Insurance", { money: true })}
          {text("lienRegistrationFee", "Lien registration fee", {
            money: true,
          })}
          {text("netAmountFinanced", "Net amount to be financed", {
            money: true,
          })}
          {text("costOfBorrowing", "Cost of borrowing (%)")}
        </div>

        <div
          className="flex flex-col gap-2 rounded-lg bg-muted p-4"
          aria-live="polite"
          data-testid="sale-totals"
        >
          <p className="text-sm font-medium">Worked out for you</p>
          {result("Sub-total", totals.subTotal1Cents)}
          {result("Net difference", totals.netDifferenceCents)}
          {result(
            `Tax on net difference (${ratePercent(taxRateBps)}%)`,
            totals.taxCents,
          )}
          {result("Sub-total after tax and fees", totals.subTotal2Cents)}
          {result(
            `Tax on insurance (${ratePercent(taxRateBps)}%)`,
            totals.insuranceTaxCents,
          )}
          {result("Total balance due", totals.totalBalanceDueCents, true)}
        </div>
      </section>

      <section className={boxClass}>
        {yesNo("asIs", 'Vehicle sold "as is"')}
      </section>

      {finalizing && (
        <section
          role="alertdialog"
          aria-label="Finalize the contract"
          className="flex flex-col gap-3 rounded-lg border-2 border-foreground p-4"
        >
          <h2 className="font-medium">Finalize the contract?</h2>
          <p className="text-sm">
            A final contract cannot be changed. It keeps every value and all of
            its wording exactly as they are now. Total balance due:{" "}
            <strong>{contractMoney(totals.totalBalanceDueCents)}</strong>.
          </p>
          <label className="flex min-h-11 items-center gap-3 text-sm">
            <input
              type="checkbox"
              className="size-5"
              checked={markSold}
              onChange={(event) => setMarkSold(event.target.checked)}
            />
            Mark this car as sold
          </label>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              className="h-11 px-6"
              disabled={pending}
              onClick={finalizeNow}
            >
              {pending ? "Working…" : "Yes, finalize"}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-11 px-4"
              disabled={pending}
              onClick={() => setFinalizing(false)}
            >
              Not yet
            </Button>
          </div>
        </section>
      )}

      <div className="sticky bottom-14 z-10 -mx-4 flex flex-wrap items-center gap-3 border-t bg-background p-4 md:bottom-0">
        <Button type="submit" disabled={pending} className="h-11 px-6">
          {pending ? "Working…" : "Save draft"}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="h-11 px-4"
          disabled={pending || finalizing}
          onClick={() => {
            setMessage(null);
            setFinalizing(true);
          }}
        >
          <FileCheck2 aria-hidden className="size-4" />
          Finalize…
        </Button>
        {!confirmDelete ? (
          <Button
            type="button"
            variant="ghost"
            className="h-11 px-4"
            disabled={pending}
            onClick={() => setConfirmDelete(true)}
          >
            Delete draft
          </Button>
        ) : (
          <>
            <Button
              type="button"
              variant="destructive"
              className="h-11 px-4"
              disabled={pending}
              onClick={deleteDraft}
            >
              Yes, delete this draft
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-11 px-4"
              disabled={pending}
              onClick={() => setConfirmDelete(false)}
            >
              Cancel
            </Button>
          </>
        )}
        {dirty && !message && (
          <p className="text-sm text-amber-700 dark:text-amber-400">
            Unsaved changes
          </p>
        )}
        {message && (
          <p
            role={message.bad ? "alert" : "status"}
            className={
              message.bad
                ? "text-sm text-destructive"
                : "text-sm text-emerald-700 dark:text-emerald-400"
            }
          >
            {message.text}
          </p>
        )}
      </div>
    </form>
  );
}
