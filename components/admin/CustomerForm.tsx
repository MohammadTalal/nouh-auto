"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { LicencePhotoField } from "@/components/admin/LicencePhotoField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ActionResult } from "@/lib/action-result";
import { isExpired } from "@/lib/licence/aamva";
import { uploadLicencePhoto } from "@/lib/storage/documents";
import { customerSchema, type CustomerInput } from "@/lib/validation/customer";

type Props = {
  dealerId: string;
  // null for a new customer
  customerId: string | null;
  initial: CustomerInput;
  // today's date at the dealer, "2026-12-01", for the expired-licence warning
  today: string;
  save: (
    customerId: string | null,
    values: CustomerInput,
  ) => Promise<ActionResult<{ id: string }>>;
  savePhoto: (customerId: string, path: string) => Promise<ActionResult>;
  // a new customer made from Create deal goes back there
  forDeal?: boolean;
};

const FIELDS: Array<{
  name: keyof CustomerInput;
  label: string;
  type?: string;
  autoComplete?: string;
  wide?: boolean;
}> = [
  { name: "firstName", label: "First name" },
  { name: "middleName", label: "Middle name" },
  { name: "lastName", label: "Last name" },
  { name: "addressLine", label: "Address", wide: true },
  { name: "city", label: "City" },
  { name: "province", label: "Province" },
  { name: "postalCode", label: "Postal code" },
  { name: "phone", label: "Phone", type: "tel" },
  { name: "email", label: "Email", type: "email" },
  { name: "licenceNumber", label: "Licence number" },
  { name: "licenceExpiry", label: "Licence expiry", type: "date" },
];

// the customer's details: filled from the licence photo, then checked by staff
export function CustomerForm({
  dealerId,
  customerId,
  initial,
  today,
  save,
  savePhoto,
  forDeal = false,
}: Props) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [photo, setPhoto] = useState<File | null>(null);
  const [message, setMessage] = useState<{ text: string; bad: boolean } | null>(
    null,
  );
  const [pending, startTransition] = useTransition();

  const submit = () => {
    const parsed = customerSchema.safeParse(values);
    if (!parsed.success) {
      return setMessage({ text: parsed.error.issues[0].message, bad: true });
    }
    startTransition(async () => {
      const result = await save(customerId, parsed.data);
      if (!result.ok || !result.data) {
        return setMessage({
          text: result.ok ? "Could not save. Please try again." : result.error,
          bad: true,
        });
      }
      const id = result.data.id;
      let photoSaved = true;
      if (photo) {
        try {
          const path = await uploadLicencePhoto(dealerId, id, photo);
          photoSaved = (await savePhoto(id, path)).ok;
        } catch {
          photoSaved = false;
        }
      }
      if (photoSaved) setPhoto(null);
      if (customerId === null && forDeal) {
        // back to Create deal with this customer picked
        router.push(
          `/admin/sales/new?customer=${id}${photoSaved ? "" : "&photo=failed"}`,
        );
        return;
      }
      if (customerId === null) {
        router.push(
          `/admin/customers/${id}${photoSaved ? "" : "?photo=failed"}`,
        );
        return;
      }
      setMessage(
        photoSaved
          ? { text: "Saved.", bad: false }
          : {
              text: "The details were saved, but the photo was not. Please try the photo again.",
              bad: true,
            },
      );
      router.refresh();
    });
  };

  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <LicencePhotoField
        hasPhoto={photo !== null}
        onPhoto={(file, fields) => {
          setPhoto(file);
          setMessage(null);
          // what the card says replaces what was typed; phone and email stay
          if (fields) setValues((current) => ({ ...current, ...fields }));
        }}
      />
      {photo && (
        <p className="text-sm text-muted-foreground">
          The photo is saved with the customer when you press Save.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FIELDS.map(({ name, label, type, wide }) => (
          <div
            key={name}
            className={
              wide
                ? "flex flex-col gap-1.5 sm:col-span-2 lg:col-span-3"
                : "flex flex-col gap-1.5"
            }
          >
            <Label htmlFor={`customer-${name}`}>{label}</Label>
            <Input
              id={`customer-${name}`}
              name={name}
              type={type ?? "text"}
              // personal details: the browser should not remember them
              autoComplete="off"
              value={values[name]}
              onChange={(event) => {
                setMessage(null);
                setValues((current) => ({
                  ...current,
                  [name]: event.target.value,
                }));
              }}
              className="h-11"
            />
            {name === "licenceExpiry" &&
              isExpired(values.licenceExpiry, today) && (
                <p
                  role="status"
                  className="text-sm text-amber-700 dark:text-amber-400"
                >
                  This licence has expired. You can still save.
                </p>
              )}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending} className="h-11 px-6">
          {pending
            ? "Saving…"
            : customerId === null
              ? "Save customer"
              : "Save changes"}
        </Button>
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
      </div>
    </form>
  );
}
