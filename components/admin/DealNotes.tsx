"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import type { ActionResult } from "@/lib/action-result";
import { MAX_DEAL_NOTES } from "@/lib/validation/deal";

// staff notes on a deal; never printed, and still editable once delivered
export function DealNotes({
  saleId,
  initial,
  save,
}: {
  saleId: string;
  initial: string;
  save: (saleId: string, notes: string) => Promise<ActionResult>;
}) {
  const router = useRouter();
  const [notes, setNotes] = useState(initial);
  const [message, setMessage] = useState<{ text: string; bad: boolean } | null>(
    null,
  );
  const [pending, startTransition] = useTransition();

  return (
    <section
      aria-label="Notes"
      className="flex flex-col gap-3 rounded-lg border p-4"
    >
      <Label htmlFor="deal-notes">Notes</Label>
      <textarea
        id="deal-notes"
        rows={8}
        maxLength={MAX_DEAL_NOTES}
        value={notes}
        onChange={(event) => {
          setNotes(event.target.value);
          setMessage(null);
        }}
        className="w-full rounded-lg border border-input bg-background p-3 text-sm"
      />
      <p className="text-sm text-muted-foreground">
        For your team only. Notes are never printed on the contract.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant="outline"
          className="h-11 self-start px-4"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const result = await save(saleId, notes);
              setMessage(
                result.ok
                  ? { text: "Notes saved.", bad: false }
                  : { text: result.error, bad: true },
              );
              if (result.ok) router.refresh();
            })
          }
        >
          Save notes
        </Button>
        {message && (
          <p
            role={message.bad ? "alert" : "status"}
            className={message.bad ? "text-sm text-destructive" : "text-sm"}
          >
            {message.text}
          </p>
        )}
      </div>
    </section>
  );
}
