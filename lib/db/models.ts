import type {
  Features,
  HomeSections,
  Hours,
  Socials,
  Theme,
} from "@/lib/validation/dealer-settings";
import type { DisclosureDetails } from "@/lib/validation/disclosures";
import type { Database } from "./types";

export type DealerRole = Database["public"]["Enums"]["dealer_role"];

// the dealer as public pages and components see it (SPEC 13)
export type DealerPublic = {
  id: string;
  slug: string;
  name: string;
  phone: string | null;
  email: string | null;
  addressLine: string | null;
  city: string | null;
  province: string | null;
  postalCode: string | null;
  mapEmbedUrl: string | null;
  // the dealer's Google page, for the Google reviews' attribution (SPEC 26.2)
  googleMapsUrl: string | null;
  timezone: string;
  logoUrl: string | null;
  faviconUrl: string | null;
  heroImageUrl: string | null;
  heroVideoUrl: string | null;
  heroHeadline: string | null;
  heroSubheadline: string | null;
  aboutBlurb: string | null;
  registrationNote: string | null;
  theme: Theme;
  hours: Hours;
  socials: Socials;
  features: Features;
  homeSections: HomeSections;
  financingUrl: string | null;
  taxRateBps: number;
  defaultInterestRateBps: number;
  defaultTermMonths: number;
  priceDisclaimer: string;
  primaryHostname: string;
};

export type Photo = {
  id: string;
  fullUrl: string;
  thumbUrl: string;
  width: number;
  height: number;
  alt: string;
};

// a car as lists and cards see it (SPEC 13)
export type VehicleCardData = {
  id: string;
  slug: string;
  status: "coming_soon" | "available" | "sold";
  year: number;
  make: string;
  model: string;
  trim: string | null;
  odometerKm: number | null;
  transmission: string | null;
  drivetrain: string | null;
  fuelType: string | null;
  priceCents: number | null;
  specialPriceCents: number | null;
  callForPrice: boolean;
  cover: Photo | null;
  photoCount: number;
  // for the list view's spec table
  stockNumber: string;
  vin: string | null;
  engine: string | null;
  exteriorColor: string | null;
  interiorColor: string | null;
  fuelCityL100km: number | null;
  fuelHwyL100km: number | null;
  // the list view links its history badge here
  historyReportUrl: string | null;
  // the dealer's tags for the car, such as "Certified"
  tags: string[];
  condition: "used" | "new";
};

export type VehicleDetail = VehicleCardData & {
  bodyType: string | null;
  exteriorColor: string | null;
  interiorColor: string | null;
  engine: string | null;
  cylinders: number | null;
  doors: number | null;
  seats: number | null;
  fuelCityL100km: number | null;
  fuelHwyL100km: number | null;
  description: string | null;
  features: string[];
  disclosures: string | null;
  historyReportUrl: string | null;
  repairReportUrl: string | null;
  windowStickerUrl: string | null;
  videoUrl: string | null;
  disclosureDetails: DisclosureDetails;
  photos: Photo[];
  soldAt: string | null;
};

export type FacetOption = { value: string; count: number };

// filter choices and counts for one dealer and one status (SPEC 10)
export type Facets = {
  total: number;
  makes: FacetOption[];
  modelsByMake: Record<string, FacetOption[]>;
  bodies: FacetOption[];
  transmissions: FacetOption[];
  fuels: FacetOption[];
  colors: FacetOption[];
};

// what proxy.ts needs to route a hostname
export type HostMatch = {
  slug: string;
  isPrimary: boolean;
  primaryHostname: string | null;
};
