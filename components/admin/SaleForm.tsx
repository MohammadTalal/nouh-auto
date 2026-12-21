"use client";

import { FileCheck2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import type { ActionResult } from "@/lib/action-result";
import { contractDate } from "@/lib/dates";
import { contractMoney, saleTotals } from "@/lib/finance/sale";
import type { ContractParties } from "@/lib/sales/contract";
import { financeShown, settleDeal } from "@/lib/sales/deal-plan";
import { cn } from "@/lib/utils";
import {
  DEAL_TYPE_LABEL,
  DEAL_TYPES,
  type DealParts,
  type DealType,
} from "@/lib/validation/deal";
import {
  saleAmounts,
  saleSchema,
  type SaleDetails,
} from "@/lib/validation/sale";
import { CustomerSelect, type CustomerChoice } from "./CustomerSelect";
import {
  BreakdownSection,
  Check,
  FinanceSection,
  SettlementSection,
  TextField,
  TradeInSection,
  Unit,
  YesNo,
  boxClass,
  gridClass,
  type SetDetail,
  type TextKey,
} from "./DealSections";

type Manager = { name: string; registrationNumber: string };

type Props = {
  saleId: string;
  customerId: string;
  parties: ContractParties;
  initial: SaleDetails;
  deal: DealParts;
  customers: CustomerChoice[];
  // the dealer's users with a name, for the manager picker
  managers: Manager[];
  // the Notes tab, saved on its own
  notes: ReactNode;
  save: (
    saleId: string,
    values: SaleDetails,
    parts: DealParts,
  ) => Promise<ActionResult>;
  remove: (saleId: string) => Promise<ActionResult>;
  finalize: (
    saleId: string,
    values: SaleDetails,
    markSold: boolean,
    parts: DealParts,
  ) => Promise<ActionResult<{ carNotMarked: boolean }>>;
  setStatus: (
    saleId: string,
    to: "draft" | "cancelled",
  ) => Promise<ActionResult>;
};

const TABS = ["Deal", "Trade in", "Worksheet", "Notes"] as const;
type Tab = (typeof TABS)[number];
const selectClass =
  "h-11 rounded-lg border border-input bg-background px-3 text-sm";

function ReadOnly({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="min-h-5 font-medium break-words">{value || "—"}</span>
    </div>
  );
}

// An open deal in tabs (SPEC 29): the deal and the contract's first page,
// the trade-in, the money worksheet, and notes
export function SaleForm({
  saleId,
  customerId,
  parties,
  initial,
  deal,
  customers,
  managers,
  notes,
  save,
  remove,
  finalize,
  setStatus,
}: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("Deal");
  const [values, setValues] = useState(initial);
  const [parts, setParts] = useState(deal);
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState<{ text: string; bad: boolean } | null>(
    null,
  );
  const [confirm, setConfirm] = useState<"delete" | "cancel" | null>(null);
  const [finalizing, setFinalizing] = useState(false);
  const [markSold, setMarkSold] = useState(true);
  const [pending, startTransition] = useTransition();
  const { dealer, purchaser, vehicle, taxRateBps } = parties;
  const settled = settleDeal(values, taxRateBps);
  const totals = saleTotals(saleAmounts(settled, taxRateBps));

  const set: SetDetail = (key, value) => {
    setDirty(true);
    setMessage(null);
    setValues((current) => ({ ...current, [key]: value }));
  };
  const setPart = <K extends keyof DealParts>(key: K, value: DealParts[K]) => {
    setDirty(true);
    setMessage(null);
    setParts((current) => ({ ...current, [key]: value }));
  };
  const field = (
    name: TextKey,
    label: string,
    options: { type?: string; money?: boolean } = {},
  ) => (
    <TextField
      values={values}
      set={set}
      name={name}
      label={label}
      type={options.type}
      money={options.money}
    />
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

  // checks the form; the first problem is shown
  const parse = () => {
    const parsed = saleSchema.safeParse(values);
    if (!parsed.success) {
      setMessage({ text: parsed.error.issues[0].message, bad: true });
      return null;
    }
    return parsed.data;
  };

  const submit = () => {
    const data = parse();
    if (!data) return;
    startTransition(async () => {
      const outcome = await save(saleId, data, parts);
      if (!outcome.ok) return setMessage({ text: outcome.error, bad: true });
      setDirty(false);
      setMessage({ text: "Draft saved.", bad: false });
      router.refresh();
    });
  };

  const finalizeNow = () => {
    const data = parse();
    if (!data) return setFinalizing(false);
    startTransition(async () => {
      const outcome = await finalize(saleId, data, markSold, parts);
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

  const confirmNow = () =>
    startTransition(async () => {
      const outcome =
        confirm === "delete"
          ? await remove(saleId)
          : await setStatus(saleId, "cancelled");
      if (!outcome.ok) return setMessage({ text: outcome.error, bad: true });
      if (confirm === "delete") router.push("/admin/sales");
      setConfirm(null);
      router.refresh();
    });

  const panel = (name: Tab, children: ReactNode) => (
    <div
      role="tabpanel"
      id={`deal-panel-${name}`}
      aria-labelledby={`deal-tab-${name}`}
      hidden={tab !== name}
      className="flex flex-col gap-5"
    >
      {children}
    </div>
  );

  return (
    <div className="flex flex-col gap-5">
      <div
        role="tablist"
        aria-label="Deal sections"
        className="sticky top-0 z-10 -mx-4 flex overflow-x-auto border-b bg-background px-4"
      >
        {TABS.map((name) => (
          <button
            key={name}
            type="button"
            role="tab"
            id={`deal-tab-${name}`}
            aria-selected={tab === name}
            aria-controls={`deal-panel-${name}`}
            onClick={() => setTab(name)}
            className={cn(
              "min-h-11 shrink-0 border-b-2 px-4 text-sm",
              tab === name
                ? "border-foreground font-semibold"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {name}
          </button>
        ))}
      </div>

      <form
        noValidate
        className="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        {panel(
          "Deal",
          <>
            <section className={boxClass} aria-label="Deal">
              <h2 className="font-medium">Deal</h2>
              <div className={gridClass}>
                {field("saleDate", "Deal date", { type: "date" })}
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="deal-type">Deal type</Label>
                  <select
                    id="deal-type"
                    className={selectClass}
                    value={parts.dealType}
                    onChange={(event) =>
                      setPart("dealType", event.target.value as DealType)
                    }
                  >
                    {DEAL_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {DEAL_TYPE_LABEL[type]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="deal-wholesale">Retail or wholesale</Label>
                  <select
                    id="deal-wholesale"
                    className={selectClass}
                    value={parts.wholesale ? "wholesale" : "retail"}
                    onChange={(event) =>
                      setPart("wholesale", event.target.value === "wholesale")
                    }
                  >
                    <option value="retail">Retail</option>
                    <option value="wholesale">Wholesale</option>
                  </select>
                </div>
              </div>
            </section>

            <section className={boxClass}>
              <h2 className="font-medium">Customers</h2>
              <div className={gridClass}>
                <ReadOnly label="Primary customer" value={purchaser.name} />
                <ReadOnly label="Phone" value={purchaser.phone} />
                <ReadOnly label="Email" value={purchaser.email} />
                <ReadOnly
                  label="Address"
                  value={[
                    purchaser.addressLine,
                    purchaser.city,
                    purchaser.province,
                    purchaser.postalCode,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                />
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
              <div className={gridClass}>
                {field("purchaserFax", "Fax no.")}
                <CustomerSelect
                  id="deal-co-customer"
                  label="Secondary customer (optional)"
                  customers={customers}
                  value={parts.coCustomerId}
                  onChange={(id) => setPart("coCustomerId", id)}
                  exclude={customerId}
                  optional
                />
              </div>
            </section>

            <section className={boxClass}>
              <h2 className="font-medium">Vehicle and delivery</h2>
              <div className={gridClass}>
                <ReadOnly
                  label="Car"
                  value={[
                    vehicle.year,
                    vehicle.make,
                    vehicle.model,
                    vehicle.trim,
                  ]
                    .filter(Boolean)
                    .join(" ")}
                />
                <ReadOnly label="Colour" value={vehicle.colour} />
                <ReadOnly label="Stock #" value={vehicle.stockNumber} />
                <ReadOnly label="VIN #" value={vehicle.vin} />
              </div>
              <div className={gridClass}>
                {field("odometer", "Distance travelled")}
                <Unit
                  values={values}
                  set={set}
                  name="odometerUnit"
                  legend="Distance travelled in"
                />
                {field("deliveryDate", "Delivery date", { type: "date" })}
                {field("deliveryTime", "Delivery time", { type: "time" })}
              </div>
              <div className="flex flex-col">
                <Check
                  values={values}
                  set={set}
                  name="odometerHigher"
                  label="The total distance the vehicle has been driven is believed to be higher"
                />
                <Check
                  values={values}
                  set={set}
                  name="odometerUnknown"
                  label="The total distance the vehicle has been driven is unknown and may be substantially higher than the reading shown on the odometer"
                />
                <Check
                  values={values}
                  set={set}
                  name="odometerHigherYes"
                  label="Beside the delivery date: the total distance is believed to be higher (prints YES when ticked, NO when not)"
                />
              </div>
            </section>

            <section className={boxClass}>
              <h2 className="font-medium">Sales person and manager</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {field("salesPersonName", "Sales person name")}
                {field("salesPersonReg", "Sales person reg no.")}
              </div>
              {managers.length > 0 && (
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="sale-managerPick">Pick the manager</Label>
                  <select
                    id="sale-managerPick"
                    className={selectClass}
                    value=""
                    onChange={(event) => {
                      const picked = managers[Number(event.target.value)];
                      if (!picked) return;
                      set("managerName", picked.name);
                      set("managerReg", picked.registrationNumber);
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
                {field("managerName", "Manager's name")}
                {field("managerReg", "Manager's reg no.")}
              </div>
            </section>

            <section className={boxClass}>
              <h2 className="font-medium">Insurance</h2>
              <div className={gridClass}>
                {field("insuranceCompany", "Insurance company")}
                {field("insurancePolicy", "Policy no.")}
                {field("insuranceExpiry", "Expiry", { type: "date" })}
                {field("insuranceAgent", "Agent")}
                {field("insuranceAgentPhone", "Agent phone no.")}
              </div>
            </section>

            <section className={boxClass}>
              <h2 className="font-medium">Warranty</h2>
              <div className={gridClass}>
                {field("warrantyCompany", "Company")}
                {field("warrantyPeriod", "Period")}
              </div>
              {area("warrantyExtended", "Extended warranty description", 2)}
              {area("warrantyDealer", "Dealer warranty description", 2)}
            </section>

            <section className={boxClass}>
              <h2 className="font-medium">Comments</h2>
              {area("comments", "Comments", 4)}
              <YesNo
                values={values}
                set={set}
                name="asIs"
                legend='Vehicle sold "as is"'
              />
            </section>

            <section className={boxClass}>
              <h2 className="font-medium">Dealer</h2>
              <div className={gridClass}>
                <ReadOnly label="Name" value={dealer.name} />
                <ReadOnly label="Phone" value={dealer.phone} />
                <ReadOnly label="Tax ID / HST #" value={dealer.taxId} />
                <ReadOnly label="Dealer #" value={dealer.registrationNumber} />
              </div>
              <p className="text-sm text-muted-foreground">
                These come from Settings, Profile.
              </p>
            </section>
          </>,
        )}

        {panel("Trade in", <TradeInSection values={values} set={set} />)}

        {panel(
          "Worksheet",
          <>
            <SettlementSection values={values} set={set} />
            {financeShown(values, parts.dealType) && (
              <FinanceSection
                values={values}
                set={set}
                taxRateBps={taxRateBps}
              />
            )}
            <BreakdownSection
              values={values}
              taxRateBps={taxRateBps}
              finance={financeShown(values, parts.dealType)}
            />
          </>,
        )}

        {tab !== "Notes" && (
          <>
            {finalizing && (
              <section
                role="alertdialog"
                aria-label="Finalize the contract"
                className="flex flex-col gap-3 rounded-lg border-2 border-foreground p-4"
              >
                <h2 className="font-medium">Finalize the contract?</h2>
                <p className="text-sm">
                  A final contract cannot be changed. It keeps every value and
                  all of its wording exactly as they are now. Total balance due:{" "}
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
              {confirm === null ? (
                <>
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-11 px-4"
                    disabled={pending}
                    onClick={() => setConfirm("cancel")}
                  >
                    Cancel deal
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-11 px-4"
                    disabled={pending}
                    onClick={() => setConfirm("delete")}
                  >
                    Delete draft
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    type="button"
                    variant="destructive"
                    className="h-11 px-4"
                    disabled={pending}
                    onClick={confirmNow}
                  >
                    {confirm === "delete"
                      ? "Yes, delete this draft"
                      : "Yes, cancel the deal"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11 px-4"
                    disabled={pending}
                    onClick={() => setConfirm(null)}
                  >
                    Keep it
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
          </>
        )}
      </form>

      {panel("Notes", notes)}
    </div>
  );
}
