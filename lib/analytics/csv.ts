// A table as CSV text, safe to open in a spreadsheet. Pure.

// a cell that starts like a formula is opened as text, not run
const SAFE = /^[=+\-@\t\r]/;

function cell(value: string | number): string {
  let text = String(value);
  if (typeof value === "string" && SAFE.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(
  headers: string[],
  rows: Array<Array<string | number>>,
): string {
  return [headers, ...rows].map((row) => row.map(cell).join(",")).join("\r\n");
}

// "Leads per week" to "leads-per-week-2026-11-01-to-2026-11-30.csv"
export function csvFileName(title: string, from: string, to: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${slug}-${from}-to-${to}.csv`;
}
