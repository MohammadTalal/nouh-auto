import type { Socials } from "@/lib/validation/dealer-settings";

// Outline logos for the dealer's social links, drawn like the other icons
// (paths from Tabler Icons, MIT licence). The icon library has no brand logos.
const PATHS: Record<keyof Socials, string[]> = {
  instagram: [
    "M4 8a4 4 0 0 1 4 -4h8a4 4 0 0 1 4 4v8a4 4 0 0 1 -4 4h-8a4 4 0 0 1 -4 -4z",
    "M9 12a3 3 0 1 0 6 0a3 3 0 0 0 -6 0",
    "M16.5 7.5v.01",
  ],
  facebook: [
    "M7 10v4h3v7h4v-7h3l1 -4h-4v-2a1 1 0 0 1 1 -1h3v-4h-3a5 5 0 0 0 -5 5v2h-3",
  ],
  tiktok: [
    "M21 7.917v4.034a9.948 9.948 0 0 1 -5 -1.951v4.5a6.5 6.5 0 1 1 -8 -6.326v4.326a2.5 2.5 0 1 0 4 2v-11.5h4.083a6.005 6.005 0 0 0 4.917 4.917z",
  ],
  youtube: [
    "M2 8a4 4 0 0 1 4 -4h12a4 4 0 0 1 4 4v8a4 4 0 0 1 -4 4h-12a4 4 0 0 1 -4 -4v-8z",
    "M10 9l5 3l-5 3z",
  ],
  x: [
    "M4 4l11.733 16h4.267l-11.733 -16z",
    "M4 20l6.768 -6.768m2.46 -2.46l6.772 -6.772",
  ],
  googleBusiness: [
    "M20.945 11a9 9 0 1 1 -3.284 -5.997l-2.655 2.392a5.5 5.5 0 1 0 2.119 6.605h-4.125v-3h7.945z",
  ],
};

export const SOCIAL_NAMES: Record<keyof Socials, string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  tiktok: "TikTok",
  youtube: "YouTube",
  x: "X",
  googleBusiness: "Google",
};

export function SocialIcon({
  network,
  className = "size-5",
}: {
  network: keyof Socials;
  className?: string;
}) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {PATHS[network].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
