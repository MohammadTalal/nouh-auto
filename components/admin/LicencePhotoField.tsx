"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { LicenceFields } from "@/lib/licence/aamva";
import {
  CANNOT_OPEN,
  LICENCE_READ,
  NO_BARCODE,
  partlyRead,
} from "@/lib/licence/messages";
import { readLicencePhoto } from "@/lib/licence/read";

type Props = {
  // the chosen photo, and the fields read from its barcode (null when unreadable);
  // a field the barcode did not give is ""
  onPhoto: (file: File, fields: LicenceFields | null) => void;
  hasPhoto: boolean;
};

// what the last photo gave, and the line shown for it
type Status =
  { kind: "idle" | "reading" } | { kind: "read" | "failed"; message: string };

// takes a photo of the back of a driver's licence and reads its barcode in the browser
export function LicencePhotoField({ onPhoto, hasPhoto }: Props) {
  const camera = useRef<HTMLInputElement>(null);
  const library = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  const choose = async (file: File | undefined) => {
    if (!file) return;
    setStatus({ kind: "reading" });
    // the barcode is read from the original photo, tried several ways
    const result = await readLicencePhoto(file);
    if (result.kind === "read") {
      setStatus({
        kind: "read",
        message:
          result.missing.length === 0
            ? LICENCE_READ
            : partlyRead(result.missing),
      });
      onPhoto(file, result.fields);
    } else {
      setStatus({
        kind: "failed",
        message: result.kind === "cannot-open" ? CANNOT_OPEN : NO_BARCODE,
      });
      onPhoto(file, null);
    }
    if (camera.current) camera.current.value = "";
    if (library.current) library.current.value = "";
  };

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium">Driver&apos;s licence</p>
      <p className="text-sm text-muted-foreground">
        Take a photo of the back of the card, or choose one you already have.
        Lay the card flat in good light, with the whole barcode in view and no
        glare. The details are filled in for you to check.
      </p>
      <input
        ref={camera}
        type="file"
        accept="image/*"
        // on a phone this opens the back camera directly
        capture="environment"
        className="sr-only"
        aria-label="Photo of the back of the driver's licence"
        onChange={(event) => choose(event.target.files?.[0])}
      />
      <input
        ref={library}
        type="file"
        accept="image/*"
        // no capture: the phone offers its photos and files
        className="sr-only"
        aria-label="Saved photo of the back of the driver's licence"
        onChange={(event) => choose(event.target.files?.[0])}
      />
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          className="h-11 px-4"
          disabled={status.kind === "reading"}
          onClick={() => camera.current?.click()}
        >
          {status.kind === "reading"
            ? "Reading the licence…"
            : hasPhoto
              ? "Take another photo"
              : "Take a photo of the licence"}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="h-11 px-4"
          disabled={status.kind === "reading"}
          onClick={() => library.current?.click()}
        >
          Choose a photo
        </Button>
      </div>
      {status.kind === "read" && (
        <p
          role="status"
          className="text-sm text-emerald-700 dark:text-emerald-400"
        >
          {status.message}
        </p>
      )}
      {status.kind === "failed" && (
        <p role="alert" className="text-sm text-destructive">
          {status.message}
        </p>
      )}
    </div>
  );
}
