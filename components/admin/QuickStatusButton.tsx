"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/action-result";

type Props = {
  vehicleId: string;
  status: "draft" | "coming_soon" | "available" | "sold";
  setStatus: (
    vehicleId: string,
    status: string,
  ) => Promise<ActionResult<{ noPhotos: boolean }>>;
};

// one-click "Mark as sold" and "Undo sold" for a table row
export function QuickStatusButton({ vehicleId, status, setStatus }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (status === "draft") return null;
  const next = status === "sold" ? "available" : "sold";

  const change = () =>
    startTransition(async () => {
      const result = await setStatus(vehicleId, next);
      setError(result.ok ? null : result.error);
      if (result.ok) router.refresh();
    });

  return (
    <span className="inline-flex flex-col items-end gap-1">
      <Button
        type="button"
        variant="outline"
        className="h-11"
        disabled={pending}
        onClick={change}
      >
        {status === "sold" ? "Undo sold" : "Mark as sold"}
      </Button>
      {error && (
        <span role="alert" className="text-xs text-destructive">
          {error}
        </span>
      )}
    </span>
  );
}
