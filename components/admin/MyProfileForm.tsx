"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ActionResult } from "@/lib/action-result";

type Props = {
  fullName: string | null;
  registrationNumber: string | null;
  action: (
    previous: ActionResult | null,
    formData: FormData,
  ) => Promise<ActionResult>;
};

// the name and registration number that print for this person on a sales contract
export function MyProfileForm({ fullName, registrationNumber, action }: Props) {
  const [state, formAction, pending] = useActionState(action, null);

  return (
    <form action={formAction} className="flex max-w-sm flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="fullName">Full name</Label>
        <Input
          id="fullName"
          name="fullName"
          defaultValue={fullName ?? ""}
          autoComplete="name"
          maxLength={100}
          className="h-11"
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="registrationNumber">Registration number</Label>
        <Input
          id="registrationNumber"
          name="registrationNumber"
          defaultValue={registrationNumber ?? ""}
          maxLength={40}
          className="h-11"
        />
        <p className="text-xs text-muted-foreground">
          Your salesperson registration number. It prints beside your name on
          sales contracts.
        </p>
      </div>
      {state && (
        <p
          role={state.ok ? "status" : "alert"}
          className={
            state.ok
              ? "text-sm text-emerald-700 dark:text-emerald-400"
              : "text-sm text-destructive"
          }
        >
          {state.ok ? "Your profile was saved." : state.error}
        </p>
      )}
      <Button type="submit" disabled={pending} className="h-11 self-start px-6">
        {pending ? "Saving…" : "Save my profile"}
      </Button>
    </form>
  );
}
