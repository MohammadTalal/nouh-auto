import { MapPin, Phone } from "lucide-react";
import { SOCIAL_NAMES, SocialIcon } from "@/components/site/SocialIcon";
import type { DealerPublic } from "@/lib/db/models";
import { telHref } from "@/lib/inventory/format";
import type { Socials } from "@/lib/validation/dealer-settings";
import { mapsSearchUrl } from "./ClassicHeader";

// Small call, map and social buttons fixed at the left edge (SPEC 27.1).
// Wide screens only: on a phone the header's own buttons do the same.
export function FloatingDock({ dealer }: { dealer: DealerPublic }) {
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
      className="fixed top-1/2 left-0 z-20 hidden -translate-y-1/2 flex-col rounded-r-lg bg-site-secondary/90 shadow-lg md:flex"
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
