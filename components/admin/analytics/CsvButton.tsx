"use client";

import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toCsv } from "@/lib/analytics/csv";

// downloads a table as a CSV file, made here in the browser
export function CsvButton({
  fileName,
  headers,
  rows,
  label,
}: {
  fileName: string;
  headers: string[];
  rows: Array<Array<string | number>>;
  label: string;
}) {
  const download = () => {
    // a byte order mark so a spreadsheet reads the text as UTF-8
    const blob = new Blob(["﻿" + toCsv(headers, rows)], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Button
      type="button"
      variant="outline"
      className="h-11 gap-2 px-3"
      aria-label={`Download CSV: ${label}`}
      onClick={download}
      disabled={rows.length === 0}
    >
      <Download aria-hidden className="size-4" />
      Download CSV
    </Button>
  );
}
