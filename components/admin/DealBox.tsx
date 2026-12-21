"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import type { ActionResult } from "@/lib/action-result";
import {
  DEAL_TYPE_LABEL,
  DEAL_TYPES,
  dealPartsSchema,
  type DealParts,
  type DealType,
} from "@/lib/validation/deal";
import { CustomerSelect, type CustomerChoice } from "./CustomerSelect";

type Props = {
  saleId: string;
  customerId: string;
  dealType: DealType;
  wholesale: boolean;
  coCustomerId: string;
  customers: CustomerChoice[];
  save: (saleId: string, values: DealParts) => Promise<ActionResult>;
  setStatus: (
    saleId: string,
    to: "draft" | "cancelled",
  ) => Promise<ActionResult>;
};

const selectClass =
  "h-11 rounded-lg border border-input bg-background px-3 text-sm";

// the deal type, retail or wholesale, the second buyer, and Cancel deal
export function DealBox(props: Props) {
  const router = useRouter();
  const [dealType, setDealType] = useState(props.dealType);
  const [wholesale, setWholesale] = useState(props.wholesale);
  const [coCustomerId, setCoCustomerId] = useState(props.coCustomerId);
  const [message, setMessage] = useState<{ text: string; bad: boolean } | null>(
    null,
  );
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [pending, startTransition] = useTransition();

  const save = () => {
    const parsed = dealPartsSchema.safeParse({
      dealType,
      wholesale,
      coCustomerId,
    });
    if (!parsed.success) {
      return setMessage({ text: parsed.error.issues[0].message, bad: true });
    }
    startTransition(async () => {
      const result = await props.save(props.saleId, parsed.data);
      setMessage(
        result.ok
          ? { text: "Deal saved.", bad: false }
          : { text: result.error, bad: true },
      );
      // the contract preview and the form show the second buyer
      if (result.ok) router.refresh();
    });
  };

  const cancel = () =>
    startTransition(async () => {
      const result = await props.setStatus(props.saleId, "cancelled");
      if (!result.ok) return setMessage({ text: result.error, bad: true });
      router.refresh();
    });

  return (
    <section
      aria-labelledby="deal-box"
      className="flex flex-col gap-4 rounded-lg border p-4"
    >
      <h2 id="deal-box" className="font-medium">
        Deal
      </h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="deal-type">Deal type</Label>
          <select
            id="deal-type"
            className={selectClass}
            value={dealType}
            onChange={(event) => setDealType(event.target.value as DealType)}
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
            value={wholesale ? "wholesale" : "retail"}
            onChange={(event) =>
              setWholesale(event.target.value === "wholesale")
            }
          >
            <option value="retail">Retail</option>
            <option value="wholesale">Wholesale</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <CustomerSelect
            id="deal-co-customer"
            label="Secondary customer (optional)"
            customers={props.customers}
            value={coCustomerId}
            onChange={setCoCustomerId}
            exclude={props.customerId}
            optional
          />
        </div>
      </div>
      {message && (
        <p
          role={message.bad ? "alert" : "status"}
          className={message.bad ? "text-sm text-destructive" : "text-sm"}
        >
          {message.text}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <Button
          type="button"
          variant="outline"
          className="h-11 px-4"
          disabled={pending}
          onClick={save}
        >
          Save deal
        </Button>
        {confirmCancel ? (
          <>
            <Button
              type="button"
              variant="destructive"
              className="h-11 px-4"
              disabled={pending}
              onClick={cancel}
            >
              Yes, cancel the deal
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="h-11 px-4"
              onClick={() => setConfirmCancel(false)}
            >
              Keep it open
            </Button>
          </>
        ) : (
          <Button
            type="button"
            variant="ghost"
            className="h-11 px-4 text-destructive"
            onClick={() => setConfirmCancel(true)}
          >
            Cancel deal
          </Button>
        )}
      </div>
    </section>
  );
}

// opens a cancelled deal again
export function ReopenDeal({
  saleId,
  setStatus,
}: Pick<Props, "saleId" | "setStatus">) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  return (
    <div className="flex flex-col gap-2">
      <Button
        type="button"
        variant="outline"
        className="h-11 self-start px-4"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await setStatus(saleId, "draft");
            if (!result.ok) return setError(result.error);
            router.refresh();
          })
        }
      >
        Reopen deal
      </Button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
