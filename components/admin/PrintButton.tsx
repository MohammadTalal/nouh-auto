"use client";

import { Button } from "@/components/ui/button";

// opens the browser's print dialog, which also saves as a PDF
export function PrintButton() {
  return (
    <Button type="button" className="h-11 px-6" onClick={() => window.print()}>
      Print / Save as PDF
    </Button>
  );
}
