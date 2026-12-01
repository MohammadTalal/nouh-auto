"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/action-result";

type Props = {
  customerId: string;
  hasPhoto: boolean;
  // final contracts are kept when the customer is deleted; a second confirm says so
  finalSales: number;
  removePhoto: (customerId: string) => Promise<ActionResult>;
  remove: (customerId: string) => Promise<ActionResult>;
};

// delete the licence photo, or the customer (asked once, or twice with final contracts)
export function CustomerDangerZone({
  customerId,
  hasPhoto,
  finalSales,
  removePhoto,
  remove,
}: Props) {
  const router = useRouter();
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const deletePhoto = () =>
    startTransition(async () => {
      const result = await removePhoto(customerId);
      setError(result.ok ? null : result.error);
      if (result.ok) router.refresh();
    });

  const confirm = () => {
    if (step === 1 && finalSales > 0) return setStep(2);
    startTransition(async () => {
      const result = await remove(customerId);
      if (!result.ok) return setError(result.error);
      router.push("/admin/customers");
      router.refresh();
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {hasPhoto && step === 0 && (
          <Button
            type="button"
            variant="outline"
            className="h-11 px-4"
            disabled={pending}
            onClick={deletePhoto}
          >
            Delete the licence photo
          </Button>
        )}
        {step === 0 && (
          <Button
            type="button"
            variant="destructive"
            className="h-11 px-4"
            disabled={pending}
            onClick={() => setStep(1)}
          >
            Delete customer
          </Button>
        )}
      </div>
      {step > 0 && (
        <div role="alertdialog" className="flex flex-col gap-3">
          <p className="text-sm">
            {step === 1
              ? "Delete this customer? Their licence photo and any draft sales are deleted for good."
              : `This customer has ${finalSales} final ${finalSales === 1 ? "contract" : "contracts"}. Final contracts are kept and still open from Sales. Delete the customer anyway?`}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="destructive"
              className="h-11 px-4"
              disabled={pending}
              onClick={confirm}
            >
              {step === 1 ? "Yes, delete" : "Yes, delete the customer"}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-11 px-4"
              disabled={pending}
              onClick={() => setStep(0)}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
