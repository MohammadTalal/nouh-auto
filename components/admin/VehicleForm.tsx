"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ScanBarcode } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import {
  useForm,
  useWatch,
  type FieldErrors,
  type FieldPath,
} from "react-hook-form";
import { ColourPicker } from "@/components/admin/ColourPicker";
import { TagEditor } from "@/components/admin/TagEditor";
import { VinScanner } from "@/components/admin/VinScanner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ActionResult } from "@/lib/action-result";
import { formatPrice } from "@/lib/inventory/format";
import { cn } from "@/lib/utils";
import {
  BODY_TYPES,
  DRIVETRAINS,
  FUEL_TYPES,
  labelFor,
  TRANSMISSIONS,
  VEHICLE_FEATURES,
} from "@/lib/validation/constants";
import {
  BRAND_LABEL,
  BRANDS,
  DISCLOSURE_QUESTIONS,
  disclosureTemplate,
  readDisclosureDetails,
} from "@/lib/validation/disclosures";
import {
  formAnswers,
  vehicleFormSchema,
  type VehicleFormInput,
  type VehicleFormValues,
} from "@/lib/validation/vehicle";
import type { DecodedVin } from "@/lib/vin/map";

type Props = {
  vehicle?: { id: string; values: VehicleFormInput };
  // today at the dealer, "2026-12-01": a new car's in-stock date
  today: string;
  actions: {
    save: (
      vehicleId: string | null,
      input: VehicleFormInput,
    ) => Promise<ActionResult<{ id: string }>>;
    decodeVin: (vin: string) => Promise<ActionResult<DecodedVin>>;
  };
};

type Name = FieldPath<VehicleFormInput>;

const empty = (today: string): VehicleFormInput => ({
  stockNumber: "",
  vin: "",
  condition: "used",
  inStockOn: today,
  showVin: true,
  tags: [],
  year: "",
  make: "",
  model: "",
  trim: "",
  bodyType: "",
  odometerKm: "",
  exteriorColor: "",
  interiorColor: "",
  exteriorColorName: "",
  interiorColorName: "",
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
  repairReportUrl: "",
  windowStickerUrl: "",
  videoUrl: "",
  disclosureBrand: "none",
  disclosureAnswers: formAnswers({}),
  appraisalOdometerKm: "",
  repairsTotalDollars: "",
});

const TABS = [
  { key: "general", label: "General" },
  { key: "disclosures", label: "Disclosures" },
  { key: "attachments", label: "Attachments" },
] as const;
type Tab = (typeof TABS)[number]["key"];

// the tab that holds a field, to show it when the field has a problem
const DISCLOSURE_FIELDS = new Set([
  "disclosureBrand",
  "disclosureAnswers",
  "appraisalOdometerKm",
  "repairsTotalDollars",
  "disclosures",
]);
const ATTACHMENT_FIELDS = new Set([
  "historyReportUrl",
  "repairReportUrl",
  "windowStickerUrl",
  "videoUrl",
]);
function tabWithError(errors: FieldErrors<VehicleFormInput>): Tab {
  const names = Object.keys(errors);
  if (
    names.some(
      (name) => !DISCLOSURE_FIELDS.has(name) && !ATTACHMENT_FIELDS.has(name),
    )
  )
    return "general";
  return names.some((name) => DISCLOSURE_FIELDS.has(name))
    ? "disclosures"
    : "attachments";
}

// N/A, Yes and No as three big buttons
const ANSWER_CHOICES = [
  { value: "", label: "N/A" },
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
] as const;

const controlClass =
  "h-11 w-full rounded-lg border border-input bg-background px-3 text-sm";
const areaClass =
  "min-h-28 w-full rounded-lg border border-input bg-background p-3 text-sm";

export function VehicleForm({ vehicle, today, actions }: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("general");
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
    control,
    reset,
    formState: { errors, isDirty },
  } = useForm<VehicleFormInput, unknown, VehicleFormValues>({
    resolver: zodResolver(vehicleFormSchema),
    defaultValues: vehicle?.values ?? empty(today),
  });

  // warn before leaving the page with unsaved changes
  useEffect(() => {
    if (!isDirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty]);

  const [scanning, setScanning] = useState(false);

  // scanned is true when the VIN came from the camera
  const decode = (scanned = false) =>
    startDecoding(async () => {
      const result = await actions.decodeVin(String(getValues("vin") ?? ""));
      if (!result.ok || !result.data) {
        const text = result.ok ? "Could not read this VIN." : result.error;
        return setVinNotice({
          text: scanned ? `VIN scanned. ${text}` : text,
          bad: true,
        });
      }
      const entries = Object.entries(result.data) as Array<[Name, unknown]>;
      entries.forEach(([name, value]) =>
        setValue(name, String(value), { shouldDirty: true }),
      );
      setVinNotice({
        text: `${scanned ? "VIN scanned. " : ""}Filled ${entries.length} fields from the VIN. Check them before you save.`,
        bad: false,
      });
    });

  const tags = useWatch({ control, name: "tags" }) ?? [];

  // writes the full disclosure from the answers, for staff to check
  const fillFromTemplate = () => {
    const values = getValues();
    const repairs = Number(values.repairsTotalDollars);
    const text = disclosureTemplate(
      readDisclosureDetails({
        brand: values.disclosureBrand,
        answers: values.disclosureAnswers,
        repairsTotalCents:
          Number.isInteger(repairs) && repairs > 0 ? repairs * 100 : null,
      }),
      formatPrice,
    );
    setValue("disclosures", text, { shouldDirty: true });
  };

  const save = handleSubmit(
    (values) =>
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
    // show the tab with the first problem
    (problems) => setTab(tabWithError(problems)),
  );

  const messageOf = (name: Name) => {
    const message = errors[name as keyof typeof errors]?.message;
    return typeof message === "string" ? message : undefined;
  };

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

  return (
    <form onSubmit={save} noValidate className="flex flex-col gap-6">
      <div
        role="tablist"
        aria-label="Car details"
        className="flex gap-1 overflow-x-auto border-b"
      >
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            role="tab"
            id={`car-tab-${key}`}
            aria-selected={tab === key}
            aria-controls={`car-panel-${key}`}
            onClick={() => setTab(key)}
            className={cn(
              "min-h-11 shrink-0 border-b-2 px-4 text-sm font-medium",
              tab === key
                ? "border-brand text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id="car-panel-general"
        aria-labelledby="car-tab-general"
        hidden={tab !== "general"}
        className="flex flex-col gap-8"
      >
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
              onClick={() => decode()}
            >
              {decoding ? "Decoding…" : "Decode"}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-11 px-4"
              disabled={decoding}
              onClick={() => {
                if (!navigator.mediaDevices?.getUserMedia) {
                  return setVinNotice({
                    text: "The camera cannot be opened in this browser. Type the VIN instead.",
                    bad: true,
                  });
                }
                setVinNotice(null);
                setScanning(true);
              }}
            >
              <ScanBarcode aria-hidden className="size-4" />
              Scan VIN
            </Button>
          </div>
          {scanning && (
            <VinScanner
              onRead={(vin) => {
                setScanning(false);
                setValue("vin", vin, {
                  shouldDirty: true,
                  shouldValidate: true,
                });
                // the details are filled in straight away
                decode(true);
              }}
              onClose={(blocked) => {
                setScanning(false);
                if (blocked) {
                  setVinNotice({
                    text: "The camera could not be opened. Allow the camera for this site in the browser settings, or type the VIN.",
                    bad: true,
                  });
                }
              }}
            />
          )}
          {error("vin")}
          {checkField("showVin", "Show the VIN on the website")}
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
            {textField("inStockOn", "In stock since", { type: "date" })}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="condition">Vehicle type</Label>
              <select
                id="condition"
                className={controlClass}
                {...register("condition")}
              >
                <option value="used">Used</option>
                <option value="new">New</option>
              </select>
            </div>
            {textField("year", "Year", number)}
            {textField("make", "Make")}
            {textField("model", "Model")}
            {textField("trim", "Trim")}
            {selectField("bodyType", "Body type", BODY_TYPES)}
          </div>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">Tags</h2>
          <p className="text-sm text-muted-foreground">
            Shown on the car&apos;s card and page, for example CERTIFIED. Up to
            six.
          </p>
          <TagEditor
            tags={tags}
            onChange={(next) =>
              setValue("tags", next, {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
          />
          {error("tags")}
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

        <section className="flex flex-col gap-6">
          <h2 className="text-lg font-semibold">Colours</h2>
          <ColourPicker
            legend="Exterior colour"
            colour={register("exteriorColor")}
            name={register("exteriorColorName")}
            nameId="exteriorColorName"
            error={messageOf("exteriorColor") ?? messageOf("exteriorColorName")}
          />
          <ColourPicker
            legend="Interior colour"
            colour={register("interiorColor")}
            name={register("interiorColorName")}
            nameId="interiorColorName"
            error={messageOf("interiorColor") ?? messageOf("interiorColorName")}
          />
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
      </div>

      <div
        role="tabpanel"
        id="car-panel-disclosures"
        aria-labelledby="car-tab-disclosures"
        hidden={tab !== "disclosures"}
        className="flex flex-col gap-6"
      >
        <p className="text-sm text-muted-foreground">
          Answer what applies. N/A is not shown. Every &quot;Yes&quot; is shown
          on the car&apos;s page.
        </p>
        <div className="flex max-w-sm flex-col gap-1.5">
          <Label htmlFor="disclosureBrand">Brand</Label>
          <select
            id="disclosureBrand"
            className={controlClass}
            {...register("disclosureBrand")}
          >
            {BRANDS.map((brand) => (
              <option key={brand} value={brand}>
                {BRAND_LABEL[brand]}
              </option>
            ))}
          </select>
        </div>
        <div className="grid gap-x-8 gap-y-3 lg:grid-cols-2">
          {DISCLOSURE_QUESTIONS.map(({ key, label }) => (
            <fieldset
              key={key}
              className="flex flex-col gap-2 border-b pb-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <legend className="sr-only">{label}</legend>
              <span aria-hidden="true" className="text-sm sm:max-w-[60%]">
                {label}
              </span>
              <div className="flex shrink-0 self-start overflow-hidden rounded-lg border sm:self-auto">
                {ANSWER_CHOICES.map((choice) => (
                  <label key={choice.value} className="relative">
                    <input
                      type="radio"
                      value={choice.value}
                      className="peer sr-only"
                      {...register(`disclosureAnswers.${key}`)}
                    />
                    <span className="flex h-11 min-w-14 cursor-pointer items-center justify-center px-3 text-sm peer-checked:bg-foreground peer-checked:text-background peer-focus-visible:ring-2 peer-focus-visible:ring-ring">
                      {choice.label}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
        <div className={grid}>
          {textField(
            "appraisalOdometerKm",
            "Odometer at appraisal (km)",
            number,
          )}
          {textField(
            "repairsTotalDollars",
            "Total cost of all damage and repairs ($)",
            number,
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <Label htmlFor="disclosures">
              Complete disclosure (shown near the price)
            </Label>
            <Button
              type="button"
              variant="outline"
              className="h-11 px-4"
              onClick={fillFromTemplate}
            >
              Use template
            </Button>
          </div>
          <textarea
            id="disclosures"
            className={areaClass}
            {...register("disclosures")}
          />
          {error("disclosures")}
        </div>
      </div>

      <div
        role="tabpanel"
        id="car-panel-attachments"
        aria-labelledby="car-tab-attachments"
        hidden={tab !== "attachments"}
        className="flex flex-col gap-4"
      >
        <p className="text-sm text-muted-foreground">
          Links that start with https://. They are shown on the car&apos;s page.
        </p>
        <div className="grid gap-4 lg:grid-cols-2">
          {textField("historyReportUrl", "Vehicle history report link", {
            type: "url",
            placeholder: "https://",
          })}
          {textField("repairReportUrl", "Vehicle repair report link", {
            type: "url",
            placeholder: "https://",
          })}
          {textField("windowStickerUrl", "Window sticker link", {
            type: "url",
            placeholder: "https://",
          })}
          {textField("videoUrl", "Video link", {
            type: "url",
            placeholder: "https://",
          })}
        </div>
      </div>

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
