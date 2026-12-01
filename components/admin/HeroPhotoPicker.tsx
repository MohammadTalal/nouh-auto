"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { ActionResult } from "@/lib/action-result";
import { uploadDealerAsset } from "@/lib/storage/assets";
import {
  HERO_PHOTOS,
  heroPhotoUrl,
  libraryThumbUrl,
} from "@/lib/storage/library";

type Props = {
  dealerId: string;
  save: (path: string | null) => Promise<ActionResult>;
};

// ready-made hero photos; the chosen one is copied into the dealer's own files
export function HeroPhotoPicker({ dealerId, save }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const choose = (id: string) => {
    setBusy(id);
    startTransition(async () => {
      try {
        const response = await fetch(heroPhotoUrl(id));
        if (!response.ok) throw new Error("missing");
        const file = new File([await response.blob()], `${id}.webp`, {
          type: "image/webp",
        });
        const result = await save(
          await uploadDealerAsset(dealerId, "hero", file),
        );
        setError(result.ok ? null : result.error);
        if (result.ok) router.refresh();
      } catch {
        setError("Could not use that photo. Please try again.");
      }
      setBusy(null);
    });
  };

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium">Or choose a ready-made photo</p>
      <p className="text-sm text-muted-foreground">
        Stock photos, free to use. A photo of your own lot is always better.
      </p>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {HERO_PHOTOS.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              disabled={pending}
              onClick={() => choose(item.id)}
              aria-label={`Use the photo: ${item.label}`}
              className="flex w-full flex-col gap-1.5 rounded-lg border p-2 text-left text-xs hover:border-foreground disabled:opacity-60"
            >
              <img
                src={libraryThumbUrl("photos", item.id)}
                alt=""
                width={480}
                height={270}
                loading="lazy"
                className="aspect-video w-full rounded object-cover"
              />
              <span>{busy === item.id ? "Working…" : item.label}</span>
            </button>
          </li>
        ))}
      </ul>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
