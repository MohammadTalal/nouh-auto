"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ActionResult } from "@/lib/action-result";
import { labelFor } from "@/lib/validation/constants";
import {
  CONDITIONS,
  PREFERRED_TIMES,
  type LeadMode,
} from "@/lib/validation/lead-options";

type CarOption = { id: string; title: string };

type Props = {
  mode: LeadMode;
  dealer: { name: string };
  vehicle?: CarOption;
  vehicles?: CarOption[];
  action: (input: unknown) => Promise<ActionResult>;
};

const SUBMIT: Record<LeadMode, string> = {
  contact: "Send message",
  vehicle_inquiry: "Send question",
  test_drive: "Request test drive",
  trade_in: "Request trade-in value",
};

const controlClass =
  "h-11 w-full rounded-lg border border-input bg-background px-3 text-sm";
const areaClass =
  "min-h-28 w-full rounded-lg border border-input bg-background p-3 text-sm";

// one form, four modes; it checks with the shared schema before it sends (SPEC 14)
export function LeadForm({ mode, dealer, vehicle, vehicles, action }: Props) {
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const id = (name: string) => `${mode}-${name}`;

  if (sent) {
    return (
      <div role="status" className="rounded-lg border bg-muted p-6">
        <p className="text-lg font-semibold">Thank you. We got your request.</p>
        <p className="mt-1 text-muted-foreground">
          {dealer.name} will get back to you soon.
        </p>
      </div>
    );
  }

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const input = {
      ...Object.fromEntries(data),
      mode,
      consent: data.get("consent") === "on",
      ...(vehicle ? { vehicleId: vehicle.id } : {}),
    };

    // the shared schema is downloaded now, not with the page
    const { leadSchema } = await import("@/lib/validation/lead");
    const checked = leadSchema.safeParse(input);
    if (!checked.success) {
      const next: Record<string, string> = {};
      for (const issue of checked.error.issues) {
        const key = String(issue.path[0] ?? "form");
        next[key] ??= issue.message;
      }
      setFormError("Please check the marked fields.");
      return setErrors(next);
    }

    setErrors({});
    setFormError(null);
    startTransition(async () => {
      const result = await action(input);
      if (result.ok) return setSent(true);
      setFormError(result.error);
    });
  };

  const error = (name: string) =>
    errors[name] ? (
      <p
        id={`${id(name)}-error`}
        role="alert"
        className="text-sm text-destructive"
      >
        {errors[name]}
      </p>
    ) : null;

  const field = (
    name: string,
    label: string,
    props: React.ComponentProps<"input"> = {},
  ) => (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id(name)}>{label}</Label>
      <Input
        id={id(name)}
        name={name}
        className="h-11"
        aria-invalid={Boolean(errors[name])}
        aria-describedby={errors[name] ? `${id(name)}-error` : undefined}
        {...props}
      />
      {error(name)}
    </div>
  );

  const select = (
    name: string,
    label: string,
    options: Array<[value: string, text: string]>,
    placeholder: string,
  ) => (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id(name)}>{label}</Label>
      <select
        id={id(name)}
        name={name}
        defaultValue=""
        className={controlClass}
        aria-invalid={Boolean(errors[name])}
      >
        <option value="">{placeholder}</option>
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
      {error(name)}
    </div>
  );

  const grid = "grid gap-4 sm:grid-cols-2";

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      {vehicle && (
        <p className="rounded-md bg-muted p-3 text-sm">
          About: <span className="font-medium">{vehicle.title}</span>
        </p>
      )}

      <div className={grid}>
        {field("name", "Your name", { autoComplete: "name" })}
        {field("phone", "Phone", { type: "tel", autoComplete: "tel" })}
      </div>
      {field("email", "Email", { type: "email", autoComplete: "email" })}

      {mode === "test_drive" && (
        <>
          {!vehicle &&
            select(
              "vehicleId",
              "Which car? (optional)",
              (vehicles ?? []).map((car) => [car.id, car.title]),
              "Not sure yet",
            )}
          <div className={grid}>
            {field("preferredDate", "Preferred date", { type: "date" })}
            {select(
              "preferredTime",
              "Time of day",
              PREFERRED_TIMES.map((time) => [time, labelFor(time)]),
              "Choose a time",
            )}
          </div>
        </>
      )}

      {mode === "trade_in" && (
        <>
          <div className={grid}>
            {field("tradeYear", "Year of your car", { inputMode: "numeric" })}
            {field("tradeMake", "Make")}
            {field("tradeModel", "Model")}
            {field("tradeTrim", "Trim (optional)")}
            {field("tradeOdometerKm", "Odometer (km)", {
              inputMode: "numeric",
            })}
            {select(
              "condition",
              "Condition",
              CONDITIONS.map((condition) => [condition, labelFor(condition)]),
              "Choose the condition",
            )}
          </div>
          {field("tradeVin", "VIN (optional)", { maxLength: 17 })}
        </>
      )}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={id("message")}>
          {mode === "contact" ? "Message" : "Message (optional)"}
        </Label>
        <textarea
          id={id("message")}
          name={mode === "trade_in" ? "notes" : "message"}
          className={areaClass}
          aria-invalid={Boolean(errors.message)}
        />
        {error("message")}
        {error("notes")}
      </div>

      {/* honeypot: hidden from people, tempting for bots */}
      <div aria-hidden className="absolute left-[-9999px] h-0 overflow-hidden">
        <label>
          Company
          <input type="text" name="company" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="flex flex-col gap-1">
        <label className="flex min-h-11 items-start gap-3 text-sm">
          <input type="checkbox" name="consent" className="mt-0.5 size-5" />
          <span>
            I agree that {dealer.name} may contact me about this request.{" "}
            <Link prefetch={false} href="/privacy" className="underline">
              Privacy policy
            </Link>
          </span>
        </label>
        {error("consent")}
      </div>

      {formError && (
        <p role="alert" className="text-sm text-destructive">
          {formError}
        </p>
      )}
      <Button
        type="submit"
        disabled={pending}
        className="btn-primary h-12 self-start bg-brand px-6 text-base text-brand-foreground hover:bg-brand/90"
      >
        {pending ? "Sending…" : SUBMIT[mode]}
      </Button>
    </form>
  );
}
