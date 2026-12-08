"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/action-result";
import { uploadDealerAsset } from "@/lib/storage/assets";
import type { AssetKind } from "@/lib/storage/paths";

type Props = {
  label: string;
  hint?: string;
  kind: AssetKind;
  dealerId: string;
  memberId?: string;
  currentUrl: string | null;
  save: (path: string | null) => Promise<ActionResult>;
};

// uploads one image (logo, favicon, hero or team photo) and records its path
export function AssetUploader({
  label,
  hint,
  kind,
  dealerId,
  memberId,
  currentUrl,
  save,
}: Props) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const finish = (result: ActionResult) => {
    setError(result.ok ? null : result.error);
    if (result.ok) router.refresh();
  };

  const upload = (file: File | undefined) => {
    if (!file) return;
    startTransition(async () => {
      try {
        const path = await uploadDealerAsset(dealerId, kind, file, memberId);
        finish(await save(path));
      } catch (cause) {
        const unsupported =
          cause instanceof Error && cause.message === "unsupported";
        setError(
          unsupported
            ? "This file type is not supported. Use PNG, JPEG, WebP or SVG."
            : "Upload failed. Please try again.",
        );
      }
      if (input.current) input.current.value = "";
    });
  };

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium">{label}</p>
      {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
      <div className="flex flex-wrap items-center gap-3">
        {currentUrl ? (
          <img
            src={currentUrl}
            alt={`Current ${label.toLowerCase()}`}
            width={160}
            height={80}
            className="h-20 w-auto max-w-40 rounded border bg-muted object-contain"
          />
        ) : (
          <span className="flex h-20 w-32 items-center justify-center rounded border border-dashed text-xs text-muted-foreground">
            None
          </span>
        )}
        <Button
          type="button"
          variant="outline"
          className="h-11 px-4"
          disabled={pending}
          onClick={() => input.current?.click()}
        >
          {pending ? "Working…" : currentUrl ? "Replace" : "Upload"}
        </Button>
        {currentUrl && (
          <Button
            type="button"
            variant="ghost"
            className="h-11 px-4"
            disabled={pending}
            // several uploaders share a page; say which picture goes
            aria-label={`Remove ${label.toLowerCase()}`}
            onClick={() =>
              startTransition(async () => finish(await save(null)))
            }
          >
            Remove
          </Button>
        )}
        <input
          ref={input}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          className="sr-only"
          aria-label={`Choose ${label.toLowerCase()}`}
          onChange={(event) => upload(event.target.files?.[0])}
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
