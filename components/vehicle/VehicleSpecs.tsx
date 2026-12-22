import type { VehicleDetail } from "@/lib/db/models";
import { formatKm } from "@/lib/inventory/format";
import { labelFor } from "@/lib/validation/constants";

const label = (value: string | null) => (value ? labelFor(value) : null);
const count = (value: number | null) => (value === null ? null : String(value));
const litres = (value: number | null) =>
  value === null ? null : `${value.toFixed(1)} L/100 km`;

// the spec table on the car page; rows with no value are left out
export function VehicleSpecs({ vehicle }: { vehicle: VehicleDetail }) {
  const rows: Array<[string, string | null]> = [
    ["Condition", vehicle.condition === "new" ? "New" : "Used"],
    ["Stock number", vehicle.stockNumber],
    ["Year", String(vehicle.year)],
    ["Make", vehicle.make],
    ["Model", vehicle.model],
    ["Trim", vehicle.trim],
    ["Body type", label(vehicle.bodyType)],
    [
      "Odometer",
      vehicle.odometerKm === null ? null : formatKm(vehicle.odometerKm),
    ],
    ["Transmission", label(vehicle.transmission)],
    ["Drivetrain", label(vehicle.drivetrain)],
    ["Fuel type", label(vehicle.fuelType)],
    ["Engine", vehicle.engine],
    ["Cylinders", count(vehicle.cylinders)],
    ["Exterior colour", vehicle.exteriorColor],
    ["Interior colour", vehicle.interiorColor],
    ["Doors", count(vehicle.doors)],
    ["Seats", count(vehicle.seats)],
    ["Fuel use, city", litres(vehicle.fuelCityL100km)],
    ["Fuel use, highway", litres(vehicle.fuelHwyL100km)],
    ["VIN", vehicle.vin],
  ];

  return (
    <dl className="grid gap-x-8 sm:grid-cols-2">
      {rows
        .filter(([, value]) => value)
        .map(([name, value]) => (
          <div key={name} className="flex justify-between gap-4 border-b py-2">
            <dt className="text-muted-foreground">{name}</dt>
            <dd className="text-right font-medium">{value}</dd>
          </div>
        ))}
    </dl>
  );
}
