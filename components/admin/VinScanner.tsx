"use client";

import { CameraScanner } from "@/components/admin/CameraScanner";
import { readVinFrame } from "@/lib/vin/scan";

type Props = {
  onRead: (vin: string) => void;
  // closed without a read; blocked is true when the camera could not be opened
  onClose: (blocked: boolean) => void;
};

// scans the VIN barcode on the driver's door frame or the windshield label
export function VinScanner({ onRead, onClose }: Props) {
  return (
    <CameraScanner
      label="Scan the VIN"
      instruction="Point the camera at the VIN barcode on the driver's door frame or the windshield."
      tip="Still looking. Move closer so the barcode fills the frame, and keep it sharp and well lit."
      // a long, thin barcode
      frameClass="aspect-[4/1] w-[92%]"
      read={readVinFrame}
      onFound={onRead}
      onClose={onClose}
    />
  );
}
