"use client";

import { UserPlus } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ActionResult } from "@/lib/action-result";
import { cn } from "@/lib/utils";
import {
  createDealSchema,
  DEAL_STATUS_LABEL,
  DEAL_TYPE_LABEL,
  DEAL_TYPES,
  type CreateDeal,
  type DealType,
} from "@/lib/validation/deal";
import { CustomerPicker, type PickedCustomer } from "./CustomerPicker";

export type DealCar = { id: string; label: string };
export type DealPerson = { id: string; name: string };

type Props = {
  today: string;
  cars: DealCar[];
  team: DealPerson[];
  customer: PickedCustomer | null;
  salesPersonId: string;
  create: (values: CreateDeal) => Promise<ActionResult>;
  search: (text: string) => Promise<PickedCustomer[]>;
};

const boxClass = "flex flex-col gap-4 rounded-lg border p-4";
const gridClass = "grid gap-4 sm:grid-cols-2";
const selectClass =
  "h-11 rounded-lg border border-input bg-background px-3 text-sm";

// Create deal (SPEC 29): details, customers, the car and delivery on one page
export function DealCreateForm({
  today,
  cars,
  team,
  customer: firstCustomer,
  salesPersonId,
  create,
  search,
}: Props) {
  const [saleDate, setSaleDate] = useState(today);
  const [dealType, setDealType] = useState<DealType>("cash");
  const [wholesale, setWholesale] = useState(false);
  const [customer, setCustomer] = useState(firstCustomer);
  const [coCustomer, setCoCustomer] = useState<PickedCustomer | null>(null);
  const [vehicleId, setVehicleId] = useState("");
  const [deliveryDate, setDeliveryDate] = useState("");
  const [deliveryTime, setDeliveryTime] = useState("");
  const [managerId, setManagerId] = useState("");
  const [salesPerson, setSalesPerson] = useState(salesPersonId);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const submit = () => {
    const parsed = createDealSchema.safeParse({
      saleDate,
      dealType,
      wholesale,
      customerId: customer?.id ?? "",
      coCustomerId: coCustomer?.id ?? "",
      vehicleId,
      deliveryDate,
      deliveryTime,
      managerId,
      salesPersonId: salesPerson,
    });
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    setError("");
    startTransition(async () => {
      // on success the server opens the new deal
      const result = await create(parsed.data);
      if (!result.ok) setError(result.error);
    });
  };

  const people = (
    id: string,
    label: string,
    value: string,
    set: (v: string) => void,
  ) => (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <select
        id={id}
        className={selectClass}
        value={value}
        onChange={(event) => set(event.target.value)}
      >
        <option value="">Nobody yet</option>
        {team.map((person) => (
          <option key={person.id} value={person.id}>
            {person.name}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <section className={boxClass} aria-labelledby="deal-details">
        <h2 id="deal-details" className="font-medium">
          Details
        </h2>
        <div className={gridClass}>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="deal-date">Deal date</Label>
            <Input
              id="deal-date"
              type="date"
              className="h-11"
              value={saleDate}
              onChange={(event) => setSaleDate(event.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="deal-type">Deal type</Label>
            <select
              id="deal-type"
              className={selectClass}
              value={dealType}
              onChange={(event) => setDealType(event.target.value as DealType)}
            >
              {DEAL_TYPES.map((type) => (
                <option key={type} value={type}>
                  {DEAL_TYPE_LABEL[type]}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium">Deal status</span>
            <span className="flex min-h-11 items-center text-muted-foreground">
              {DEAL_STATUS_LABEL.draft} (Delivered once the contract is final)
            </span>
          </div>
          <fieldset className="flex flex-col gap-1.5">
            <legend className="mb-1.5 text-sm font-medium">
              Retail or wholesale
            </legend>
            <div className="flex gap-4">
              {[
                [false, "Retail"],
                [true, "Wholesale"],
              ].map(([value, label]) => (
                <label
                  key={String(label)}
                  className="flex min-h-11 items-center gap-2 text-sm"
                >
                  <input
                    type="radio"
                    name="deal-wholesale"
                    className="size-4"
                    checked={wholesale === value}
                    onChange={() => setWholesale(value === true)}
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      </section>

      <section className={boxClass} aria-labelledby="deal-customers">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="deal-customers" className="font-medium">
            Customers
          </h2>
          <Link
            href="/admin/customers/new?for=deal"
            className={cn(
              buttonVariants({ variant: "outline" }),
              "h-11 gap-2 px-4",
            )}
          >
            <UserPlus aria-hidden className="size-4" />
            Add new customer
          </Link>
        </div>
        <div className={gridClass}>
          <CustomerPicker
            label="Primary customer"
            picked={customer}
            onPick={setCustomer}
            search={search}
            exclude={coCustomer?.id}
          />
          <CustomerPicker
            label="Secondary customer (optional)"
            picked={coCustomer}
            onPick={setCoCustomer}
            search={search}
            exclude={customer?.id}
          />
        </div>
      </section>

      <section className={boxClass} aria-labelledby="deal-inventory">
        <h2 id="deal-inventory" className="font-medium">
          Inventory
        </h2>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="deal-car">Car</Label>
          <select
            id="deal-car"
            className={selectClass}
            value={vehicleId}
            onChange={(event) => setVehicleId(event.target.value)}
          >
            <option value="">Pick a car in stock</option>
            {cars.map((car) => (
              <option key={car.id} value={car.id}>
                {car.label}
              </option>
            ))}
          </select>
          <p className="text-sm text-muted-foreground">
            Only cars in stock with a VIN are listed.
          </p>
        </div>
      </section>

      <section className={boxClass} aria-labelledby="deal-delivery">
        <h2 id="deal-delivery" className="font-medium">
          Delivery
        </h2>
        <div className={gridClass}>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="deal-delivery-date">Delivery date</Label>
            <Input
              id="deal-delivery-date"
              type="date"
              className="h-11"
              value={deliveryDate}
              onChange={(event) => setDeliveryDate(event.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="deal-delivery-time">Delivery time</Label>
            <Input
              id="deal-delivery-time"
              type="time"
              className="h-11"
              value={deliveryTime}
              onChange={(event) => setDeliveryTime(event.target.value)}
            />
          </div>
          {people("deal-manager", "Approved by", managerId, setManagerId)}
          {people("deal-sales", "Salesperson", salesPerson, setSalesPerson)}
        </div>
      </section>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button
        type="submit"
        disabled={pending}
        className="btn-primary h-11 self-start px-6"
      >
        {pending ? "Creating…" : "Create deal"}
      </Button>
    </form>
  );
}
