import { MapPin, Phone } from "lucide-react";
import { SOCIAL_NAMES, SocialIcon } from "@/components/site/SocialIcon";
import type { DealerPublic } from "@/lib/db/models";
import { telHref } from "@/lib/inventory/format";
import { cn } from "@/lib/utils";
import type { Socials } from "@/lib/validation/dealer-settings";
import { mapsSearchUrl } from "./ClassicHeader";

// where the buttons sit: against the middle of the left edge, or in a corner with a gap
const PLACES = {
  show: "top-1/2 left-0 -translate-y-1/2 rounded-r-lg",
  bottomLeft: "bottom-4 left-4 rounded-lg",
  bottomRight: "right-4 bottom-4 rounded-lg",
} as const;

// Small call, map and social buttons fixed on the screen (SPEC 27.1).
// Wide screens only: on a phone the header's own buttons do the same.
export function FloatingDock({
  dealer,
  place,
}: {
  dealer: DealerPublic;
  place: keyof typeof PLACES;
}) {
  const maps = mapsSearchUrl(dealer);
  const social = (
    Object.entries(dealer.socials) as Array<[keyof Socials, string]>
  ).find(([, url]) => typeof url === "string" && url.startsWith("https://"));
  const item =
    "flex size-11 items-center justify-center text-site-secondary-foreground hover:text-brand";
  if (!dealer.phone && !maps && !social) return null;
  return (
    <aside
      aria-label="Quick contact"
      className={cn(
        "fixed z-20 hidden flex-col bg-site-secondary/90 shadow-lg md:flex",
        PLACES[place],
      )}
    >
      {dealer.phone && (
        <a
          href={telHref(dealer.phone)}
          aria-label={`Call ${dealer.phone}`}
          className={item}
        >
          <Phone aria-hidden className="size-5" />
        </a>
      )}
      {maps && (
        <a
          href={maps}
          target="_blank"
          rel="noopener"
          aria-label="Directions"
          className={item}
        >
          <MapPin aria-hidden className="size-5" />
        </a>
      )}
      {social && (
        <a
          href={social[1]}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={SOCIAL_NAMES[social[0]]}
          className={item}
        >
          <SocialIcon network={social[0]} />
        </a>
      )}
    </aside>
  );
}
