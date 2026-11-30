import type { DealerPublic } from "@/lib/db/models";

const DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

// "10:00" to "10:00 a.m."
function clock(time: string): string {
  const [hour, minute] = time.split(":").map(Number);
  const suffix = hour < 12 ? "a.m." : "p.m.";
  return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${suffix}`;
}

export function HoursTable({ dealer }: { dealer: DealerPublic }) {
  if (dealer.hours.length === 0) return null;
  // Monday first, Sunday last
  const order = [1, 2, 3, 4, 5, 6, 0];

  return (
    <table className="w-full max-w-sm text-sm">
      <caption className="sr-only">Opening hours</caption>
      <tbody>
        {order.map((day) => {
          const entry = dealer.hours.find((item) => item.day === day);
          return (
            <tr key={day} className="border-b last:border-b-0">
              <th scope="row" className="py-2 pr-4 text-left font-medium">
                {DAYS[day]}
              </th>
              <td className="py-2 text-right">
                {entry?.open && entry.close
                  ? `${clock(entry.open)} to ${clock(entry.close)}`
                  : "Closed"}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
