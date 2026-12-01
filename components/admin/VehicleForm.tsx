"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { useForm, type FieldPath } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ActionResult } from "@/lib/action-result";
import {
  BODY_TYPES,
  COLOURS,
  DRIVETRAINS,
  FUEL_TYPES,
  labelFor,
  TRANSMISSIONS,
  VEHICLE_FEATURES,
} from "@/lib/validation/constants";
import {
  vehicleFormSchema,
  type VehicleFormInput,
  type VehicleFormValues,
} from "@/lib/validation/vehicle";
import type { DecodedVin } from "@/lib/vin/map";

type Props = {
  vehicle?: { id: string; values: VehicleFormInput };
  actions: {
    save: (
      vehicleId: string | null,
      input: VehicleFormInput,
    ) => Promise<ActionResult<{ id: string }>>;
    decodeVin: (vin: string) => Promise<ActionResult<DecodedVin>>;
  };
};

type Name = FieldPath<VehicleFormInput>;

const EMPTY: VehicleFormInput = {
  stockNumber: "",
  vin: "",
  year: "",
  make: "",
  model: "",
  trim: "",
  bodyType: "",
  odometerKm: "",
  exteriorColor: "",
  interiorColor: "",
  transmission: "",
  drivetrain: "",
  fuelType: "",
  engine: "",
  cylinders: "",
  doors: "",
  seats: "",
  fuelCityL100km: "",
  fuelHwyL100km: "",
  priceDollars: "",
  specialPriceDollars: "",
  callForPrice: false,
  isFeatured: false,
  description: "",
  features: [],
  disclosures: "",
  historyReportUrl: "",
};

const controlClass =
  "h-11 w-full rounded-lg border border-input bg-background px-3 text-sm";
const areaClass =
  "min-h-28 w-full rounded-lg border border-input bg-background p-3 text-sm";

export function VehicleForm({ vehicle, actions }: Props) {
  const router = useRouter();
  const [saving, startSaving] = useTransition();
  const [decoding, startDecoding] = useTransition();
  const [notice, setNotice] = useState<{ text: string; bad: boolean } | null>(
    null,
  );
  const [vinNotice, setVinNotice] = useState<{
    text: string;
    bad: boolean;
  } | null>(null);

  const {
    register,
    handleSubmit,
    getValues,
    setValue,
    reset,
    formState: { errors, isDirty },
  } = useForm<VehicleFormInput, unknown, VehicleFormValues>({
    resolver: zodResolver(vehicleFormSchema),
    defaultValues: vehicle?.values ?? EMPTY,
  });

  // warn before leaving the page with unsaved changes
  useEffect(() => {
    if (!isDirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty]);

  const decode = () =>
    startDecoding(async () => {
      const result = await actions.decodeVin(String(getValues("vin") ?? ""));
      if (!result.ok || !result.data) {
        const text = result.ok ? "Could not read this VIN." : result.error;
        return setVinNotice({ text, bad: true });
      }
      const entries = Object.entries(result.data) as Array<[Name, unknown]>;
      entries.forEach(([name, value]) =>
        setValue(name, String(value), { shouldDirty: true }),
      );
      setVinNotice({
        text: `Filled ${entries.length} fields from the VIN. Check them before you save.`,
        bad: false,
      });
    });

  const save = handleSubmit((values) =>
    startSaving(async () => {
      const result = await actions.save(vehicle?.id ?? null, values);
      if (!result.ok || !result.data) {
        const text = result.ok ? "Could not save." : result.error;
        return setNotice({ text, bad: true });
      }
      if (!vehicle) {
        reset(getValues());
        return router.push(`/admin/inventory/${result.data.id}`);
      }
      reset(getValues());
      setNotice({ text: "Saved.", bad: false });
      router.refresh();
    }),
  );

  const error = (name: Name) => {
    const message = errors[name as keyof typeof errors]?.message;
    return typeof message === "string" ? (
      <p role="alert" className="text-sm text-destructive">
        {message}
      </p>
    ) : null;
  };

  const textField = (
    name: Name,
    label: string,
    props: React.ComponentProps<"input"> = {},
  ) => (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} className="h-11" {...props} {...register(name)} />
      {error(name)}
    </div>
  );

  const selectField = (
    name: Name,
    label: string,
    options: readonly string[],
    display: (value: string) => string = labelFor,
  ) => (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={name}>{label}</Label>
      <select id={name} className={controlClass} {...register(name)}>
        <option value="">Not set</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {display(option)}
          </option>
        ))}
      </select>
      {error(name)}
    </div>
  );

  const checkField = (name: Name, label: string) => (
    <label className="flex min-h-11 items-center gap-3 text-sm">
      <input type="checkbox" className="size-5" {...register(name)} />
      {label}
    </label>
  );

  const number = { inputMode: "numeric" } as const;
  const grid = "grid gap-4 sm:grid-cols-2 lg:grid-cols-3";
  const same = (value: string) => value;

  return (
    <form onSubmit={save} noValidate className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">VIN</h2>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex flex-1 flex-col gap-1.5">
            <Label htmlFor="vin">VIN (17 characters)</Label>
            <Input
              id="vin"
              className="h-11 uppercase"
              maxLength={17}
              autoCapitalize="characters"
              {...register("vin")}
            />
          </div>
          <Button
            type="button"
            variant="outline"
            className="h-11 px-4"
            disabled={decoding}
            onClick={decode}
          >
            {decoding ? "Decoding…" : "Decode"}
          </Button>
        </div>
        {error("vin")}
        {vinNotice && (
          <p
            role={vinNotice.bad ? "alert" : "status"}
            className={
              vinNotice.bad
                ? "text-sm text-destructive"
                : "text-sm text-emerald-700 dark:text-emerald-400"
            }
          >
            {vinNotice.text}
          </p>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Car</h2>
        <div className={grid}>
          {textField("stockNumber", "Stock number")}
          {textField("year", "Year", number)}
          {textField("make", "Make")}
          {textField("model", "Model")}
          {textField("trim", "Trim")}
          {selectField("bodyType", "Body type", BODY_TYPES)}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Price</h2>
        <p className="text-sm text-muted-foreground">
          One all-in price. Only HST and licensing may be added on top.
        </p>
        <div className={grid}>
          {textField("priceDollars", "Price ($)", number)}
          {textField("specialPriceDollars", "Special price ($)", number)}
        </div>
        {checkField("callForPrice", "Call for price (hide the price)")}
        {checkField("isFeatured", "Featured on the home page")}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Details</h2>
        <div className={grid}>
          {textField("odometerKm", "Odometer (km)", number)}
          {selectField("exteriorColor", "Exterior colour", COLOURS, same)}
          {selectField("interiorColor", "Interior colour", COLOURS, same)}
          {selectField("transmission", "Transmission", TRANSMISSIONS)}
          {selectField("drivetrain", "Drivetrain", DRIVETRAINS)}
          {selectField("fuelType", "Fuel type", FUEL_TYPES)}
          {textField("engine", "Engine")}
          {textField("cylinders", "Cylinders", number)}
          {textField("doors", "Doors", number)}
          {textField("seats", "Seats", number)}
          {textField("fuelCityL100km", "Fuel city (L/100 km)", {
            inputMode: "decimal",
          })}
          {textField("fuelHwyL100km", "Fuel highway (L/100 km)", {
            inputMode: "decimal",
          })}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Description</h2>
        <Label htmlFor="description" className="sr-only">
          Description
        </Label>
        <textarea
          id="description"
          className={areaClass}
          {...register("description")}
        />
        {error("description")}
      </section>

      <fieldset className="flex flex-col gap-3">
        <legend className="text-lg font-semibold">Features</legend>
        <div className="grid gap-x-4 sm:grid-cols-2 lg:grid-cols-3">
          {VEHICLE_FEATURES.map((feature) => (
            <label
              key={feature}
              className="flex min-h-11 items-center gap-3 text-sm"
            >
              <input
                type="checkbox"
                value={feature}
                className="size-5"
                {...register("features")}
              />
              {feature}
            </label>
          ))}
        </div>
      </fieldset>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Disclosures and history</h2>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="disclosures">
            Disclosures (shown near the price)
          </Label>
          <textarea
            id="disclosures"
            className={areaClass}
            {...register("disclosures")}
          />
          {error("disclosures")}
        </div>
        {textField("historyReportUrl", "History report link", {
          type: "url",
          placeholder: "https://",
        })}
      </section>

      <div className="sticky bottom-14 z-10 flex items-center gap-3 border-t bg-background py-3 md:bottom-0">
        <Button type="submit" className="h-11 px-6" disabled={saving}>
          {saving ? "Saving…" : vehicle ? "Save changes" : "Save as draft"}
        </Button>
        {notice && (
          <p
            role={notice.bad ? "alert" : "status"}
            className={
              notice.bad
                ? "text-sm text-destructive"
                : "text-sm text-emerald-700 dark:text-emerald-400"
            }
          >
            {notice.text}
          </p>
        )}
        {isDirty && !notice?.bad && (
          <p className="text-sm text-muted-foreground">Unsaved changes</p>
        )}
      </div>
    </form>
  );
}
