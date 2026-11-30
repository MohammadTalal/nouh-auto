// only Google Maps may be embedded (SPEC 12); no validation library needed here
export function isGoogleMapsUrl(value: string): boolean {
  if (!URL.canParse(value)) return false;
  const url = new URL(value);
  return (
    url.protocol === "https:" &&
    url.hostname === "www.google.com" &&
    url.pathname.startsWith("/maps")
  );
}
