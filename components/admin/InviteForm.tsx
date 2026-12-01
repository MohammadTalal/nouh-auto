"use client";

import { Send } from "lucide-react";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ActionResult } from "@/lib/action-result";

type Sent = { email: string; link: string; emailed: boolean };

type Props = {
  action: (
    previous: ActionResult<Sent> | null,
    formData: FormData,
  ) => Promise<ActionResult<Sent>>;
};

// invites one person by email; the link is shown once so it can also be sent by hand
export function InviteForm({ action }: Props) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(action, null);
  const [copied, setCopied] = useState(false);
  const sent = state?.ok ? state.data : undefined;

  // show the new invitation in the list below
  useEffect(() => {
    if (sent) router.refresh();
  }, [sent, router]);

  return (
    <div className="flex flex-col gap-3">
      <form action={formAction} className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="inviteEmail">Their email</Label>
          <Input
            id="inviteEmail"
            name="email"
            type="email"
            autoComplete="off"
            required
            className="h-11 w-72 max-w-full"
          />
        </div>
        <Button type="submit" disabled={pending} className="h-11 px-6">
          <Send aria-hidden className="size-4" />
          {pending ? "Sending…" : "Send invitation"}
        </Button>
      </form>

      {state && !state.ok && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}

      {sent && (
        <div
          role="status"
          className="flex flex-col gap-2 rounded-lg border bg-muted p-3 text-sm"
        >
          <p className="font-medium">
            {sent.emailed
              ? `Invitation emailed to ${sent.email}.`
              : `Invitation made for ${sent.email}, but the email could not be sent.`}
          </p>
          <p className="text-muted-foreground">
            {sent.emailed
              ? "You can also send them this link yourself. It is shown only now."
              : "Copy this link and send it to them yourself. It is shown only now."}
          </p>
          <div className="flex flex-wrap gap-2">
            <Input
              readOnly
              aria-label="Invitation link"
              value={sent.link}
              onFocus={(event) => event.target.select()}
              className="h-11 min-w-0 flex-1 bg-background"
            />
            <Button
              type="button"
              variant="outline"
              className="h-11 px-4"
              onClick={async () => {
                await navigator.clipboard.writeText(sent.link);
                setCopied(true);
              }}
            >
              {copied ? "Copied" : "Copy link"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
