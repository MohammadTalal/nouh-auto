"use client";

import { CameraScanner, still } from "@/components/admin/CameraScanner";
import type { LicenceResult } from "@/lib/licence/aamva";
import { readLicenceFrame } from "@/lib/licence/read";

type Props = {
  // the licence was read: a still of the card, and what its barcode gave
  onRead: (photo: File, result: LicenceResult) => void;
  // closed without a read; blocked is true when the camera could not be opened
  onClose: (blocked: boolean) => void;
};

// scans the barcode on the back of a driver's licence, and keeps a still of it
export function LicenceScanner({ onRead, onClose }: Props) {
  return (
    <CameraScanner
      label="Scan the driver's licence"
      instruction="Hold the back of the card inside the frame."
      tip="Still looking. Hold the card flat and a little closer, in good light, without glare."
      // the shape of a licence
      frameClass="aspect-[1.586] w-[88%]"
      read={readLicenceFrame}
      onFound={async (result, video) => {
        const photo = await still(video);
        if (photo) onRead(photo, result);
        else onClose(false);
      }}
      onClose={onClose}
    />
  );
}
