"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/action-result";

type Status = "draft" | "coming_soon" | "available" | "sold";

type Props = {
  vehicleId: string;
  status: Status;
  actions: {
    setStatus: (
      vehicleId: string,
      status: string,
    ) => Promise<ActionResult<{ noPhotos: boolean }>>;
    duplicate: (vehicleId: string) => Promise<ActionResult<{ id: string }>>;
    remove: (vehicleId: string) => Promise<ActionResult>;
  };
};

// the status buttons each status offers, first one is the main action
const NEXT: Record<Status, Array<[Status, string]>> = {
  draft: [
    ["available", "Publish"],
    ["coming_soon", "Coming soon"],
  ],
  coming_soon: [
    ["available", "Publish"],
    ["sold", "Mark as sold"],
    ["draft", "Back to draft"],
  ],
  available: [
    ["sold", "Mark as sold"],
    ["coming_soon", "Coming soon"],
    ["draft", "Back to draft"],
  ],
  sold: [["available", "Undo sold"]],
};

export function VehicleActions({ vehicleId, status, actions }: Props) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ text: string; bad: boolean } | null>(
    null,
  );

  const changeStatus = (next: Status) =>
    startTransition(async () => {
      dialog.current?.close();
      const result = await actions.setStatus(vehicleId, next);
      if (!result.ok) return setMessage({ text: result.error, bad: true });
      setMessage(
        result.data?.noPhotos
          ? { text: "Published. This car has no photos yet.", bad: true }
          : { text: "Status updated.", bad: false },
      );
      router.refresh();
    });

  const duplicate = () =>
    startTransition(async () => {
      const result = await actions.duplicate(vehicleId);
      if (!result.ok || !result.data) {
        return setMessage({
          text: result.ok ? "Could not copy this car." : result.error,
          bad: true,
        });
      }
      router.push(`/admin/inventory/${result.data.id}`);
    });

  const remove = () =>
    startTransition(async () => {
      const result = await actions.remove(vehicleId);
      dialog.current?.close();
      if (!result.ok) return setMessage({ text: result.error, bad: true });
      router.push("/admin/inventory");
      router.refresh();
    });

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
            onClick={() => changeStatus(next)}
          >
            {label}
          </Button>
        ))}
        <Button
          type="button"
          variant="outline"
          className="h-11 px-4"
          disabled={pending}
          onClick={duplicate}
        >
          Duplicate
        </Button>
        <Button
          type="button"
          variant="destructive"
          className="h-11 px-4"
          disabled={pending}
          onClick={() => dialog.current?.showModal()}
        >
          Delete car
        </Button>
      </div>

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

      <dialog
        ref={dialog}
        aria-labelledby="delete-title"
        className="m-auto w-[min(92vw,26rem)] rounded-lg border bg-background p-6 text-foreground backdrop:bg-black/50"
      >
        <h2 id="delete-title" className="text-lg font-semibold">
          Delete this car?
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The car and all its photos will be removed for good.
        </p>
        <div className="mt-6 flex flex-col gap-2">
          {status === "available" && (
            <Button
              type="button"
              className="h-11"
              disabled={pending}
              onClick={() => changeStatus("sold")}
            >
              Mark as sold instead
            </Button>
          )}
          <Button
            type="button"
            variant="destructive"
            className="h-11"
            disabled={pending}
            onClick={remove}
          >
            Delete for good
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-11"
            onClick={() => dialog.current?.close()}
          >
            Cancel
          </Button>
        </div>
      </dialog>
    </div>
  );
}
