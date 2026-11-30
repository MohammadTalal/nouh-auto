"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ActionResult } from "@/lib/action-result";

type FormAction = (
  previous: ActionResult | null,
  formData: FormData,
) => Promise<ActionResult>;

type Props = { requestAction: FormAction; completeAction: FormAction };

export function ResetPasswordForm({ requestAction, completeAction }: Props) {
  const [email, setEmail] = useState("");
  const [requested, requestForm, requesting] = useActionState(
    requestAction,
    null,
  );
  const [completed, completeForm, completing] = useActionState(
    completeAction,
    null,
  );

  if (!requested?.ok) {
    return (
      <form action={requestForm} className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="h-11"
          />
        </div>
        <Button type="submit" disabled={requesting} className="h-11">
          {requesting ? "Sending…" : "Email me a code"}
        </Button>
        <Link href="/admin/login" className="text-sm underline">
          Back to sign in
        </Link>
      </form>
    );
  }

  return (
    <form action={completeForm} className="flex flex-col gap-4">
      <p className="text-sm">
        If that email has an account, we sent it a 6-digit code.
      </p>
      <input type="hidden" name="email" value={email} />
      <div className="flex flex-col gap-2">
        <Label htmlFor="token">Code</Label>
        <Input
          id="token"
          name="token"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          required
          className="h-11"
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="password">New password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          className="h-11"
        />
      </div>
      {completed && !completed.ok && (
        <p role="alert" className="text-sm text-destructive">
          {completed.error}
        </p>
      )}
      <Button type="submit" disabled={completing} className="h-11">
        {completing ? "Saving…" : "Set new password"}
      </Button>
    </form>
  );
}
