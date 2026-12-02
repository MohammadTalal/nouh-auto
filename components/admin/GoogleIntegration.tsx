"use client";

import { Link2, Unlink } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import type { ActionResult } from "@/lib/action-result";
import type { GoogleStatus } from "@/lib/reviews";
import { cn } from "@/lib/utils";

const RESULTS: Record<string, { text: string; bad: boolean }> = {
  connected: { text: "Google is connected.", bad: false },
  pick: { text: "Pick the business to use.", bad: false },
  denied: {
    text: "Google was not connected: access was not given.",
    bad: true,
  },
  expired: { text: "That took too long. Please try again.", bad: true },
  "no-location": {
    text: "This Google account manages no business profile. Sign in with the account that owns your Business Profile.",
    bad: true,
  },
  "not-set-up": {
    text: "Google sign-in is not set up for this site yet.",
    bad: true,
  },
  failed: {
    text: "Google could not be connected. Please try again later.",
    bad: true,
  },
};

type Props = {
  status: GoogleStatus;
  configured: boolean;
  result: string | null;
  // set when the account has several businesses
  choices: Array<{ location: string; title: string }>;
  pick: (location: string) => Promise<ActionResult>;
  disconnect: () => Promise<ActionResult>;
};

// Settings > Integrations: connect the dealer's Google Business Profile (SPEC 26.5)
export function GoogleIntegration({
  status,
  configured,
  result,
  choices,
  pick,
  disconnect,
}: Props) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const shown = result ? RESULTS[result] : undefined;

  const run = (work: () => Promise<ActionResult>) =>
    startTransition(async () => {
      const outcome = await work();
      setError(outcome.ok ? null : outcome.error);
      if (outcome.ok) router.replace("/admin/settings?tab=integrations");
    });

  return (
    <section className="flex flex-col gap-4 rounded-xl border p-4">
      <div className="flex flex-col gap-1">
        <h2 className="font-semibold">Google Business Profile</h2>
        <p className="text-sm text-muted-foreground">
          Brings in every Google review once a week, into Customer reviews,
          where you choose which ones show on your site. Sign in with the Google
          account that owns your Business Profile.
        </p>
      </div>

      {shown && !error && (
        <p
          role={shown.bad ? "alert" : "status"}
          className={cn(
            "text-sm",
            shown.bad
              ? "text-destructive"
              : "text-emerald-700 dark:text-emerald-400",
          )}
        >
          {shown.text}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      {choices.length > 0 && (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-medium">
            Which business should we use?
          </legend>
          {choices.map((choice) => (
            <Button
              key={choice.location}
              type="button"
              variant="outline"
              className="h-11 justify-start px-4"
              disabled={pending}
              onClick={() => run(() => pick(choice.location))}
            >
              {choice.title}
            </Button>
          ))}
        </fieldset>
      )}

      {status.connected ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm">
            Connected to <strong>{status.locationTitle}</strong>.
          </p>
          <Button
            type="button"
            variant="outline"
            className="h-11 gap-2 px-4"
            disabled={pending}
            onClick={() => run(disconnect)}
          >
            <Unlink aria-hidden className="size-4" />
            Disconnect
          </Button>
        </div>
      ) : configured ? (
        // a full page change: the route sends the browser on to Google
        <form method="get" action="/admin/integrations/google/start">
          <button
            type="submit"
            className={cn(buttonVariants(), "h-11 gap-2 px-4")}
          >
            <Link2 aria-hidden className="size-4" />
            Connect Google
          </button>
        </form>
      ) : (
        <p className="text-sm text-muted-foreground">
          Google sign-in is not set up for this site yet. Until then, add
          reviews by hand in Customer reviews.
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        Google reviews not brought in again for 30 days are deleted, as
        Google&apos;s rules require. Disconnecting stops the weekly import.
      </p>
    </section>
  );
}
