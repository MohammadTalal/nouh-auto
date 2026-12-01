import { cacheLife } from "next/cache";

// this year, for the footer's copyright line; worked out at most once a day
export async function currentYear(): Promise<number> {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}
