import type { DealerPublic, VehicleDetail } from "@/lib/db/models";
import { vehicleTitle } from "@/lib/inventory/links";
import { dealerOrigin } from "./meta";

const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const AVAILABILITY = {
  available: "https://schema.org/InStock",
  coming_soon: "https://schema.org/PreOrder",
  sold: "https://schema.org/SoldOut",
} as const;

// drops empty values so the output has no null fields
function clean<T extends Record<string, unknown>>(value: T): T {
  return Object.fromEntries(
    Object.entries(value).filter(
      ([, item]) => item !== null && item !== undefined && item !== "",
    ),
  ) as T;
}

// the dealership as schema.org AutoDealer, for the home and contact pages
export function autoDealerLd(dealer: DealerPublic) {
  const origin = dealerOrigin(dealer);
  return clean({
    "@context": "https://schema.org",
    "@type": "AutoDealer",
    "@id": origin ? `${origin}/#dealer` : undefined,
    name: dealer.name,
    url: origin,
    telephone: dealer.phone,
    email: dealer.email,
    image: dealer.heroImageUrl ?? dealer.logoUrl,
    logo: dealer.logoUrl,
    address: dealer.addressLine
      ? clean({
          "@type": "PostalAddress",
          streetAddress: dealer.addressLine,
          addressLocality: dealer.city,
          addressRegion: dealer.province,
          postalCode: dealer.postalCode,
          addressCountry: "CA",
        })
      : undefined,
    openingHoursSpecification: dealer.hours
      .filter((entry) => entry.open && entry.close)
      .map((entry) => ({
        "@type": "OpeningHoursSpecification",
        dayOfWeek: `https://schema.org/${DAY_NAMES[entry.day]}`,
        opens: entry.open,
        closes: entry.close,
      })),
    sameAs: Object.values(dealer.socials).filter(Boolean),
  });
}

// one car as schema.org Car with an Offer in CAD (SPEC 16)
export function carLd(dealer: DealerPublic, vehicle: VehicleDetail) {
  const origin = dealerOrigin(dealer);
  const url = origin ? `${origin}/inventory/${vehicle.slug}` : undefined;
  const price =
    vehicle.status === "sold" || vehicle.callForPrice
      ? null
      : (vehicle.specialPriceCents ?? vehicle.priceCents);

  const condition =
    vehicle.condition === "new"
      ? "https://schema.org/NewCondition"
      : "https://schema.org/UsedCondition";
  return clean({
    "@context": "https://schema.org",
    "@type": "Car",
    name: vehicleTitle(vehicle),
    url,
    image: vehicle.photos.map((photo) => photo.fullUrl),
    description: vehicle.description,
    brand: { "@type": "Brand", name: vehicle.make },
    model: vehicle.model,
    vehicleConfiguration: vehicle.trim,
    vehicleModelDate: String(vehicle.year),
    vehicleIdentificationNumber: vehicle.vin,
    sku: vehicle.stockNumber,
    bodyType: vehicle.bodyType,
    color: vehicle.exteriorColor,
    vehicleInteriorColor: vehicle.interiorColor,
    vehicleTransmission: vehicle.transmission,
    driveWheelConfiguration: vehicle.drivetrain,
    fuelType: vehicle.fuelType,
    numberOfDoors: vehicle.doors,
    vehicleSeatingCapacity: vehicle.seats,
    itemCondition: condition,
    mileageFromOdometer:
      vehicle.odometerKm === null
        ? undefined
        : {
            "@type": "QuantitativeValue",
            value: vehicle.odometerKm,
            unitCode: "KMT",
          },
    offers: clean({
      "@type": "Offer",
      url,
      priceCurrency: "CAD",
      price: price === null ? undefined : (price / 100).toFixed(2),
      availability: AVAILABILITY[vehicle.status],
      itemCondition: condition,
      seller: { "@type": "AutoDealer", name: dealer.name },
    }),
  });
}
