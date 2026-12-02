"use client";

import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/action-result";
import { cn } from "@/lib/utils";

// brings in the Google reviews now, instead of waiting for the weekly run
export function SyncNow({
  sync,
}: {
  sync: () => Promise<ActionResult<{ added: number; removed: number }>>;
}) {
  const router = useRouter();
  const [message, setMessage] = useState<{ text: string; bad: boolean } | null>(
    null,
  );
  const [pending, startTransition] = useTransition();

  const run = () =>
    startTransition(async () => {
      const result = await sync();
      if (!result.ok) return setMessage({ text: result.error, bad: true });
      const added = result.data?.added ?? 0;
      setMessage({
        text:
          added === 0
            ? "Checked. No new reviews."
            : `${added} new ${added === 1 ? "review" : "reviews"}, waiting for you to publish.`,
        bad: false,
      });
      router.refresh();
    });

  return (
    <div className="flex flex-col items-start gap-1">
      <Button
        type="button"
        variant="outline"
        className="h-11 gap-2 bg-background px-4"
        disabled={pending}
        onClick={run}
      >
        <RefreshCw
          aria-hidden
          className={cn("size-4", pending && "animate-spin")}
        />
        {pending ? "Checking Google…" : "Sync now"}
      </Button>
      {message && (
        <p
          role={message.bad ? "alert" : "status"}
          className={cn(
            "max-w-xs text-sm",
            message.bad
              ? "text-destructive"
              : "text-emerald-700 dark:text-emerald-400",
          )}
        >
          {message.text}
        </p>
      )}
    </div>
  );
}
