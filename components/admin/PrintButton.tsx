"use client";

import { Printer } from "lucide-react";

import { Button } from "@/components/ui/button";

// opens the browser's print dialog, which also saves as a PDF
export function PrintButton() {
  return (
    <Button
      type="button"
      className="h-11 gap-2 px-6"
      onClick={() => window.print()}
    >
      <Printer aria-hidden className="size-4" />
      Print / Save as PDF
    </Button>
  );
}
