"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ActionResult } from "@/lib/action-result";
import { uploadDealerAsset } from "@/lib/storage/assets";
import { MAX_FOOTER_BADGES } from "@/lib/validation/dealer-settings";

const smallButton =
  "min-h-11 rounded-lg border px-3 text-sm hover:bg-muted disabled:opacity-60";

type Props = {
  dealerId: string;
  // the saved badges with their public addresses
  badges: Array<{ path: string; name: string; url: string }>;
  add: (path: string, name: string) => Promise<ActionResult>;
  remove: (path: string) => Promise<ActionResult>;
};

// membership and partner badges for the footer (a regulator, an association, a history report provider)
export function FooterBadges({ dealerId, badges, add, remove }: Props) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState("");
  const [note, setNote] = useState<{ text: string; bad: boolean } | null>(null);
  const full = badges.length >= MAX_FOOTER_BADGES;

  const upload = (file: File | undefined) => {
    if (!file) return;
    startTransition(async () => {
      try {
        const path = await uploadDealerAsset(dealerId, "seal", file);
        const result = await add(path, name.trim());
        if (!result.ok) return setNote({ bad: true, text: result.error });
        setName("");
        setNote({ bad: false, text: "Badge added. It is on your site now." });
        router.refresh();
      } catch (cause) {
        const unsupported =
          cause instanceof Error && cause.message === "unsupported";
        setNote({
          bad: true,
          text: unsupported
            ? "Use a PNG, JPEG, WebP or SVG image."
            : "Upload failed. Please try again.",
        });
      }
      if (input.current) input.current.value = "";
    });
  };

  const discard = (path: string) =>
    startTransition(async () => {
      const result = await remove(path);
      if (!result.ok) return setNote({ bad: true, text: result.error });
      setNote({ bad: false, text: "Badge removed." });
      router.refresh();
    });

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-medium">Footer badges</p>
      <p className="text-sm text-muted-foreground">
        Logos shown in a row at the bottom of every page, for example your
        regulator, your dealer association or your history report provider. Use
        only artwork you are allowed to use.
      </p>

      {badges.length > 0 && (
        <ul className="flex flex-wrap gap-3">
          {badges.map((badge) => (
            <li
              key={badge.path}
              className="flex flex-col items-center gap-2 rounded-lg border p-2"
            >
              <img
                src={badge.url}
                alt={badge.name}
                width={160}
                height={64}
                className="h-16 w-auto max-w-40 bg-muted object-contain"
              />
              <span className="text-xs">{badge.name}</span>
              <button
                type="button"
                disabled={pending}
                onClick={() => discard(badge.path)}
                className={smallButton}
              >
                Remove {badge.name}
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="footerBadgeName">Name of the badge</Label>
          <Input
            id="footerBadgeName"
            value={name}
            maxLength={40}
            onChange={(event) => setName(event.target.value)}
            className="h-11 w-56"
          />
        </div>
        <button
          type="button"
          disabled={pending || full || name.trim() === ""}
          onClick={() => input.current?.click()}
          className={smallButton}
        >
          {pending ? "Working…" : "Upload a badge"}
        </button>
        <input
          ref={input}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          className="sr-only"
          aria-label="Choose a footer badge to upload"
          onChange={(event) => upload(event.target.files?.[0])}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        {badges.length} of {MAX_FOOTER_BADGES} badges. Type the name first (it
        is read out to people who cannot see the image), then upload.
        {full && " Remove one to add another."}
      </p>
      {note && (
        <p
          role={note.bad ? "alert" : "status"}
          className={
            note.bad
              ? "text-sm text-destructive"
              : "text-sm text-emerald-700 dark:text-emerald-400"
          }
        >
          {note.text}
        </p>
      )}
    </div>
  );
}
