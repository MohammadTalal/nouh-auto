"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/action-result";

type Status = "new" | "contacted" | "closed";

type Props = {
  leadId: string;
  status: Status;
  setStatus: (leadId: string, status: string) => Promise<ActionResult>;
  remove: (leadId: string) => Promise<ActionResult>;
};

const NEXT: Record<Status, Array<[Status, string]>> = {
  new: [
    ["contacted", "Mark contacted"],
    ["closed", "Close"],
  ],
  contacted: [
    ["closed", "Close"],
    ["new", "Mark as new"],
  ],
  closed: [["new", "Reopen"]],
};

export function LeadActions({ leadId, status, setStatus, remove }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const change = (next: Status) =>
    startTransition(async () => {
      const result = await setStatus(leadId, next);
      setError(result.ok ? null : result.error);
      if (result.ok) router.refresh();
    });

  const destroy = () => {
    if (!window.confirm("Delete this lead for good?")) return;
    startTransition(async () => {
      const result = await remove(leadId);
      if (!result.ok) return setError(result.error);
      router.push("/admin/leads");
      router.refresh();
    });
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {NEXT[status].map(([next, label], index) => (
          <Button
            key={next}
            type="button"
            variant={index === 0 ? "default" : "outline"}
            className="h-11 px-4"
            disabled={pending}
            onClick={() => change(next)}
          >
            {label}
          </Button>
        ))}
        <Button
          type="button"
          variant="destructive"
          className="h-11 px-4"
          disabled={pending}
          onClick={destroy}
        >
          Delete lead
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
