"use client";

import { MapPin } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { DealerPublic } from "@/lib/db/models";
import { isGoogleMapsUrl } from "@/lib/validation/urls";

// The one allowed third-party embed. It loads when the visitor scrolls near it,
// not with the page: the map brings over a megabyte of scripts, which would slow
// every page that shows it. The button is there for a browser that cannot tell.
export function MapEmbed({ dealer }: { dealer: DealerPublic }) {
  const [shown, setShown] = useState(false);
  const holder = useRef<HTMLDivElement>(null);
  const url = dealer.mapEmbedUrl;
  const usable = Boolean(url && isGoogleMapsUrl(url));

  useEffect(() => {
    const node = holder.current;
    if (!usable || shown || !node || !("IntersectionObserver" in window))
      return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setShown(true);
      },
      { rootMargin: "200px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [usable, shown]);

  if (!url || !usable) return null;

  if (!shown) {
    return (
      <div
        ref={holder}
        className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-3 rounded-lg bg-muted p-6 text-center"
      >
        <MapPin aria-hidden className="size-8 text-muted-foreground" />
        <Button
          type="button"
          variant="outline"
          className="h-11 bg-background px-5"
          onClick={() => setShown(true)}
        >
          Show map
        </Button>
      </div>
    );
  }

  return (
    <iframe
      src={url}
      title={`Map showing ${dealer.name}`}
      referrerPolicy="no-referrer-when-downgrade"
      className="aspect-[4/3] w-full rounded-lg border-0"
    />
  );
}
