import type { DealerPublic } from "@/lib/db/models";
import { isGoogleMapsUrl } from "@/lib/validation/forms";

// the one allowed third-party embed; a link that is not Google Maps is skipped
export function MapEmbed({ dealer }: { dealer: DealerPublic }) {
  const url = dealer.mapEmbedUrl;
  if (!url || !isGoogleMapsUrl(url)) return null;

  return (
    <iframe
      src={url}
      title={`Map showing ${dealer.name}`}
      loading="lazy"
      referrerPolicy="no-referrer-when-downgrade"
      className="aspect-[4/3] w-full rounded-lg border-0"
    />
  );
}
