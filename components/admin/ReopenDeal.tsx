"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/action-result";

// opens a cancelled deal again
export function ReopenDeal({
  saleId,
  setStatus,
}: {
  saleId: string;
  setStatus: (
    saleId: string,
    to: "draft" | "cancelled",
  ) => Promise<ActionResult>;
}) {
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
