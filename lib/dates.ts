// today's date in a time zone, as "2026-12-01"
export function todayIn(timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

// "2026-12-01" to "12/01/2026", as the contract prints dates; "" for anything else
export function contractDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return match ? `${match[2]}/${match[3]}/${match[1]}` : "";
}

// a timestamp as the dealer's local "12/01/2026"
export function localDate(iso: string, timeZone: string): string {
  const day = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
  return contractDate(day);
}

// a timestamp as the dealer's local "12/01/2026" and "05:06 PM"
export function localDateTime(
  iso: string,
  timeZone: string,
): { date: string; time: string } {
  const time = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
  return { date: localDate(iso, timeZone), time };
}
