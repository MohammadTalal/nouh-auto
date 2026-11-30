// lowercases the host header and strips the port
export function normalizeHost(header: string | null): string {
  return (header ?? "").trim().toLowerCase().replace(/:\d+$/, "");
}

// true when search engines must not index this response (SPEC 23.1):
// an unknown host served by the default dealer, or a primary host on the free test address
export function shouldNoIndex(
  match: { primaryHostname: string | null } | null,
): boolean {
  return !match || Boolean(match.primaryHostname?.endsWith(".netlify.app"));
}
