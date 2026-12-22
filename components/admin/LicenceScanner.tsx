"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { LicenceResult } from "@/lib/licence/aamva";
import { readLicenceFrame } from "@/lib/licence/read";

type Props = {
  // the licence was read: a still of the card, and what its barcode gave
  onRead: (photo: File, result: LicenceResult) => void;
  // closed without a read; blocked is true when the camera could not be opened
  onClose: (blocked: boolean) => void;
};

// after this long without a read, a tip is shown
const TIP_AFTER_MS = 12000;
// a short rest between frames keeps the phone responsive
const REST_MS = 40;

// the camera's current picture, as a JPEG file
async function still(video: HTMLVideoElement): Promise<File | null> {
  const canvas = document.createElement("canvas");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext("2d")?.drawImage(video, 0, 0);
  const blob = await new Promise<Blob | null>((done) =>
    canvas.toBlob(done, "image/jpeg", 0.92),
  );
  return blob ? new File([blob], "licence.jpg", { type: "image/jpeg" }) : null;
}

// Opens the back camera and reads the licence barcode from the live picture,
// frame after frame, until it is read. Then the camera is closed.
export function LicenceScanner({ onRead, onClose }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const [tip, setTip] = useState(false);
  const [ratio, setRatio] = useState<number | null>(null);
  // the latest callbacks, so the scan loop does not restart when they change
  const handlers = useRef({ onRead, onClose });
  useEffect(() => {
    handlers.current = { onRead, onClose };
  });

  useEffect(() => {
    let alive = true;
    let stream: MediaStream | null = null;
    const tipTimer = window.setTimeout(() => setTip(true), TIP_AFTER_MS);

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
        });
      } catch {
        if (alive) handlers.current.onClose(true);
        return;
      }
      if (!alive || !video.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      const [track] = stream.getVideoTracks();
      // keep the card in focus where the phone allows it; not in TypeScript's lists
      track
        ?.applyConstraints({
          advanced: [
            { focusMode: "continuous" } as MediaTrackConstraintSet & {
              focusMode: string;
            },
          ],
        })
        .catch(() => {});
      const element = video.current;
      element.srcObject = stream;
      await element.play().catch(() => {});

      for (let frame = 0; alive; frame++) {
        if (element.readyState >= 2 && element.videoWidth) {
          setRatio(element.videoWidth / element.videoHeight);
          const result = await readLicenceFrame(element, frame);
          if (result && alive) {
            const photo = await still(element);
            alive = false;
            stream.getTracks().forEach((each) => each.stop());
            if (photo) handlers.current.onRead(photo, result);
            else handlers.current.onClose(false);
            return;
          }
        }
        await new Promise((done) => window.setTimeout(done, REST_MS));
      }
    })();

    return () => {
      alive = false;
      window.clearTimeout(tipTimer);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Scan the driver's licence"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-black p-4 text-white"
    >
      <p className="text-center text-base font-medium">
        Hold the back of the card inside the frame.
        <br />
        It scans by itself.
      </p>
      <div
        className="relative w-full max-w-3xl overflow-hidden rounded-lg"
        style={{ aspectRatio: ratio ?? 3 / 4, maxHeight: "65vh" }}
      >
        <video
          ref={video}
          muted
          playsInline
          autoPlay
          aria-label="Camera"
          className="h-full w-full object-contain"
        />
        {/* the frame to hold the card in, the shape of a licence */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 aspect-[1.586] w-[88%] -translate-x-1/2 -translate-y-1/2 rounded-xl border-4 border-white/90"
        />
      </div>
      <p role="status" className="min-h-12 text-center text-sm text-white/80">
        {tip
          ? "Still looking. Hold the card flat and a little closer, in good light, without glare."
          : "Looking for the barcode…"}
      </p>
      <Button
        type="button"
        variant="secondary"
        className="h-11 px-6"
        onClick={() => handlers.current.onClose(false)}
      >
        Cancel
      </Button>
    </div>
  );
}
