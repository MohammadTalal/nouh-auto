"use client";

import { useEffect } from "react";
import { recordVehicleView } from "@/lib/db/views";

const BOTS = /bot|crawl|spider|slurp|preview|lighthouse|headless|monitor/i;
const DELAY_MS = 3000;

// counts one view after 3 seconds on the page, skipping obvious bots
export function ViewCounter({ vehicleId }: { vehicleId: string }) {
  useEffect(() => {
    if (BOTS.test(navigator.userAgent)) return;
    const timer = window.setTimeout(() => {
      void recordVehicleView(vehicleId).catch(() => undefined);
    }, DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [vehicleId]);

  return null;
}
