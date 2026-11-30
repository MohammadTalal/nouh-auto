import { getDealerByHostname } from "@/lib/db/domains";
import type { HostMatch } from "@/lib/db/models";

const TTL_MS = 60_000;
const cache = new Map<string, { value: HostMatch | null; expires: number }>();

// hostname to dealer, kept in memory for 60 seconds (SPEC 2.1 step 4)
export async function lookupHost(host: string): Promise<HostMatch | null> {
  if (!host) return null;
  const hit = cache.get(host);
  if (hit && hit.expires > Date.now()) return hit.value;

  try {
    const value = await getDealerByHostname(host);
    cache.set(host, { value, expires: Date.now() + TTL_MS });
    return value;
  } catch {
    return null; // a failed lookup is not cached
  }
}
