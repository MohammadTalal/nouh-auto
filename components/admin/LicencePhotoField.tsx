"use client";

import { useRef, useState } from "react";
import { LicenceScanner } from "@/components/admin/LicenceScanner";
import { Button } from "@/components/ui/button";
import type { LicenceFields, LicenceResult } from "@/lib/licence/aamva";
import {
  CAMERA_BLOCKED,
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

// Scans the barcode on the back of a driver's licence with the live camera,
// or reads it from a photo. All in the browser.
export function LicencePhotoField({ onPhoto, hasPhoto }: Props) {
  const library = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [scanning, setScanning] = useState(false);

  const read = (file: File, result: LicenceResult) => {
    setStatus({
      kind: "read",
      message:
        result.missing.length === 0 ? LICENCE_READ : partlyRead(result.missing),
    });
    onPhoto(file, result.fields);
  };

  const choose = async (file: File | undefined) => {
    if (!file) return;
    setStatus({ kind: "reading" });
    // the barcode is read from the original photo, tried several ways
    const result = await readLicencePhoto(file);
    if (result.kind === "read") {
      read(file, result);
    } else {
      setStatus({
        kind: "failed",
        message: result.kind === "cannot-open" ? CANNOT_OPEN : NO_BARCODE,
      });
      onPhoto(file, null);
    }
    if (library.current) library.current.value = "";
  };

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium">Driver&apos;s licence</p>
      <p className="text-sm text-muted-foreground">
        Scan the barcode on the back of the card with the camera, or choose a
        photo of it. The details are filled in for you to check.
      </p>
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
          onClick={() => {
            if (!navigator.mediaDevices?.getUserMedia) {
              setStatus({ kind: "failed", message: CAMERA_BLOCKED });
              return;
            }
            setStatus({ kind: "idle" });
            setScanning(true);
          }}
        >
          {status.kind === "reading"
            ? "Reading the licence…"
            : hasPhoto
              ? "Scan again"
              : "Scan the licence"}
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
      {scanning && (
        <LicenceScanner
          onRead={(file, result) => {
            setScanning(false);
            read(file, result);
          }}
          onClose={(blocked) => {
            setScanning(false);
            if (blocked) setStatus({ kind: "failed", message: CAMERA_BLOCKED });
          }}
        />
      )}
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
