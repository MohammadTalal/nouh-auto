import {
  Armchair,
  CarFront,
  Cog,
  Disc,
  DoorOpen,
  Fuel,
  Gauge,
  Leaf,
  Palette,
  Settings2,
  type LucideIcon,
} from "lucide-react";
import type { VehicleDetail } from "@/lib/db/models";
import { formatKm } from "@/lib/inventory/format";
import { labelFor } from "@/lib/validation/constants";

const label = (value: string | null) => (value ? labelFor(value) : null);

// "About this vehicle" in the Classic car page (SPEC 27.1): one tile per
// detail, each with an icon; details with no value are left out
export function VehicleSpecTiles({ vehicle }: { vehicle: VehicleDetail }) {
  const economy = [
    vehicle.fuelCityL100km !== null &&
      `City ${vehicle.fuelCityL100km.toFixed(1)}`,
    vehicle.fuelHwyL100km !== null && `Hwy ${vehicle.fuelHwyL100km.toFixed(1)}`,
  ].filter(Boolean);
  const tiles: Array<[LucideIcon, string, string | null]> = [
    [
      Gauge,
      "Odometer",
      vehicle.odometerKm === null ? null : formatKm(vehicle.odometerKm),
    ],
    [CarFront, "Body style", label(vehicle.bodyType)],
    [Cog, "Engine", vehicle.engine],
    [Palette, "Exterior colour", label(vehicle.exteriorColor)],
    [Settings2, "Transmission", label(vehicle.transmission)],
    [Palette, "Interior colour", label(vehicle.interiorColor)],
    [Disc, "Drivetrain", label(vehicle.drivetrain)],
    [
      DoorOpen,
      "Doors",
      vehicle.doors === null ? null : `${vehicle.doors} doors`,
    ],
    [Armchair, "Seats", vehicle.seats === null ? null : String(vehicle.seats)],
    [Fuel, "Fuel type", label(vehicle.fuelType)],
    [
      Leaf,
      "Fuel economy",
      economy.length > 0 ? `${economy.join(" · ")} L/100 km` : null,
    ],
  ];
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {tiles
        .filter(([, , value]) => value)
        .map(([Icon, name, value]) => (
          <li
            key={name}
            className="flex flex-col gap-2 rounded-md border bg-card p-4 text-card-foreground"
          >
            <Icon aria-hidden className="size-6 text-muted-foreground" />
            <span className="text-sm font-semibold">{name}</span>
            <span className="text-sm text-muted-foreground">{value}</span>
          </li>
        ))}
    </ul>
  );
}
