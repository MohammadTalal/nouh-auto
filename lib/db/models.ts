import type {
  Features,
  HomeSections,
  Hours,
  Socials,
  Theme,
} from "@/lib/validation/dealer-settings";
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

// what proxy.ts needs to route a hostname
export type HostMatch = {
  slug: string;
  isPrimary: boolean;
  primaryHostname: string | null;
};
