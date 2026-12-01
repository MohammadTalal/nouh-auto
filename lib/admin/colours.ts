// The admin's fixed palette (SPEC 20.1). Never the dealer's brand colour.
// Text and icon colours meet 4.5:1 on their soft background in light and dark.

export type AdminSection =
  "inventory" | "customers" | "leads" | "analytics" | "settings";

type Tone = {
  // icons and coloured text
  text: string;
  // a soft background behind an icon, an active menu item or a card
  soft: string;
  // a solid colour for charts, as a CSS colour
  chart: string;
};

const TONES = {
  blue: {
    text: "text-blue-700 dark:text-blue-300",
    soft: "bg-blue-50 dark:bg-blue-950",
    chart: "var(--color-blue-500)",
  },
  teal: {
    text: "text-teal-700 dark:text-teal-300",
    soft: "bg-teal-50 dark:bg-teal-950",
    chart: "var(--color-teal-500)",
  },
  amber: {
    text: "text-amber-800 dark:text-amber-300",
    soft: "bg-amber-50 dark:bg-amber-950",
    chart: "var(--color-amber-500)",
  },
  purple: {
    text: "text-purple-700 dark:text-purple-300",
    soft: "bg-purple-50 dark:bg-purple-950",
    chart: "var(--color-purple-500)",
  },
  gray: {
    text: "text-zinc-700 dark:text-zinc-300",
    soft: "bg-zinc-100 dark:bg-zinc-800",
    chart: "var(--color-zinc-500)",
  },
  green: {
    text: "text-green-800 dark:text-green-300",
    soft: "bg-green-50 dark:bg-green-950",
    chart: "var(--color-green-600)",
  },
  red: {
    text: "text-red-700 dark:text-red-300",
    soft: "bg-red-50 dark:bg-red-950",
    chart: "var(--color-red-500)",
  },
} satisfies Record<string, Tone>;

export type ToneName = keyof typeof TONES;

export const tone = (name: ToneName): Tone => TONES[name];

export const SECTION_TONE: Record<AdminSection, ToneName> = {
  inventory: "blue",
  customers: "teal",
  leads: "amber",
  analytics: "purple",
  settings: "gray",
};

// the car statuses: the same colours in tables, filters and charts
export const STATUS_TONE = {
  draft: "gray",
  coming_soon: "amber",
  available: "green",
  sold: "red",
} as const satisfies Record<string, ToneName>;

export const STATUS_LABEL = {
  draft: "Draft",
  coming_soon: "Coming soon",
  available: "Available",
  sold: "Sold",
} as const;

export type CarStatus = keyof typeof STATUS_TONE;

// lead types in charts
export const LEAD_TONE = {
  contact: "blue",
  vehicle_inquiry: "teal",
  test_drive: "purple",
  trade_in: "amber",
} as const satisfies Record<string, ToneName>;

export const LEAD_LABEL = {
  contact: "Contact",
  vehicle_inquiry: "Car question",
  test_drive: "Test drive",
  trade_in: "Trade-in",
} as const;

export const ADMIN_THEME_COOKIE = "admin-theme";
