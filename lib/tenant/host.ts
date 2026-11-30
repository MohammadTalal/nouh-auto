// lowercases the host header and strips the port
export function normalizeHost(header: string | null): string {
  return (header ?? "").trim().toLowerCase().replace(/:\d+$/, "");
}
