import { MapPin } from "lucide-react";
import type { CSSProperties } from "react";
import type { DealerPublic } from "@/lib/db/models";

export const FOOTER_TONES: Record<
  DealerPublic["theme"]["footerTone"],
  CSSProperties
> = {
  secondary: {},
  primary: {
    "--site-secondary": "var(--brand)",
    "--site-secondary-foreground": "var(--brand-foreground)",
  } as CSSProperties,
  plain: {
    "--site-secondary": "var(--background)",
    "--site-secondary-foreground": "var(--foreground)",
  } as CSSProperties,
};

// the dealer's address as one line: "1 Main St, Hamilton, ON, A1A 1A1"
export function addressLine(dealer: DealerPublic): string {
  return [
    dealer.addressLine,
    [dealer.city, dealer.province].filter(Boolean).join(", "),
    dealer.postalCode,
  ]
    .filter(Boolean)
    .join(", ");
}

// "We are located at ...": the top edge of the map when the page has one, else on top of the footer
export function AddressBar({
  dealer,
  place,
}: {
  dealer: DealerPublic;
  place: "map" | "footer";
}) {
  const line = addressLine(dealer);
  if (dealer.theme.footerAddressBar !== "show" || !line) return null;
  if (place === "map") {
    return (
      <p
        data-address-bar="map"
        style={FOOTER_TONES[dealer.theme.footerTone]}
        className="flex items-center gap-2 bg-site-secondary px-4 py-3 font-semibold text-site-secondary-foreground"
      >
        <MapPin aria-hidden className="size-5 shrink-0" />
        <span>We are located at {line}</span>
      </p>
    );
  }
  return (
    <p
      data-address-bar={place}
      style={FOOTER_TONES[dealer.theme.footerTone]}
      className="bg-site-secondary px-4 py-3 text-center font-semibold text-site-secondary-foreground"
    >
      We are located at {line}
    </p>
  );
}
