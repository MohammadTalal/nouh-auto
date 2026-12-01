"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { UNREADABLE_LICENCE, type LicenceFields } from "@/lib/licence/aamva";
import { readLicencePhoto } from "@/lib/licence/read";

type Props = {
  // the chosen photo, and the fields read from its barcode (null when unreadable)
  onPhoto: (file: File, fields: LicenceFields | null) => void;
  hasPhoto: boolean;
};

type Status = "idle" | "reading" | "read" | "failed";

// takes a photo of the back of a driver's licence and reads its barcode in the browser
export function LicencePhotoField({ onPhoto, hasPhoto }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<Status>("idle");

  const choose = async (file: File | undefined) => {
    if (!file) return;
    setStatus("reading");
    // the barcode is read from the original, full-size photo
    const fields = await readLicencePhoto(file);
    setStatus(fields ? "read" : "failed");
    onPhoto(file, fields);
    if (input.current) input.current.value = "";
  };

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium">Driver&apos;s licence</p>
      <p className="text-sm text-muted-foreground">
        Take a photo of the back of the card, with the whole barcode in view.
        The details are filled in for you to check.
      </p>
      <input
        ref={input}
        type="file"
        accept="image/*"
        // on a phone this opens the back camera directly
        capture="environment"
        className="sr-only"
        aria-label="Photo of the back of the driver's licence"
        onChange={(event) => choose(event.target.files?.[0])}
      />
      <Button
        type="button"
        variant="outline"
        className="h-11 self-start px-4"
        disabled={status === "reading"}
        onClick={() => input.current?.click()}
      >
        {status === "reading"
          ? "Reading the licence…"
          : hasPhoto
            ? "Take another photo"
            : "Take a photo of the licence"}
      </Button>
      {status === "read" && (
        <p role="status" className="text-sm text-emerald-700">
          Licence read. Please check the details below.
        </p>
      )}
      {status === "failed" && (
        <p role="alert" className="text-sm text-destructive">
          {UNREADABLE_LICENCE}
        </p>
      )}
    </div>
  );
}
