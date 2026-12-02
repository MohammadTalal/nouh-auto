// "slide" is one of several photos for the home page slideshow
// "badge" is the logo of the dealer's vehicle history report provider;
// "seal" is one of the membership badges in the footer
export type AssetKind =
  | "logo"
  | "favicon"
  | "hero"
  | "team"
  | "slide"
  | "badge"
  | "seal"
  // the photo behind the about section in the Classic theme (SPEC 27.1)
  | "about";
export const ASSET_EXTENSIONS = ["webp", "jpg", "png", "svg"] as const;

// dealer asset path with a version, so a replaced file gets a new name (SPEC 6)
export function dealerAssetPath(
  dealerId: string,
  kind: AssetKind,
  ext: string,
  memberId?: string,
): string {
  const name = kind === "team" ? `team/${memberId}` : kind;
  return `${dealerId}/${name}-${Date.now()}.${ext}`;
}

// true when a path the browser sent really is this dealer's asset of this kind
export function isDealerAssetPath(
  path: string,
  dealerId: string,
  kind: AssetKind,
  memberId?: string,
): boolean {
  const name = kind === "team" ? `team/${memberId}` : kind;
  const prefix = `${dealerId}/${name}-`;
  return (
    path.startsWith(prefix) &&
    new RegExp(`^\\d{10,16}\\.(${ASSET_EXTENSIONS.join("|")})$`).test(
      path.slice(prefix.length),
    )
  );
}

// file paths for one vehicle photo (SPEC 6); names are unique and never reused
export function vehiclePhotoPaths(
  dealerId: string,
  vehicleId: string,
  photoId: string,
  ext: "webp" | "jpg",
) {
  const base = `${dealerId}/${vehicleId}/${photoId}`;
  return { full: `${base}-full.${ext}`, thumb: `${base}-thumb.${ext}` };
}

// a customer's licence photo, in the private bucket (SPEC 24.5)
export function licencePhotoPath(
  dealerId: string,
  customerId: string,
  ext: "webp" | "jpg",
): string {
  return `${dealerId}/${customerId}/licence-${Date.now()}.${ext}`;
}

// true when a path the browser sent really is this customer's licence photo
export function isLicencePhotoPath(
  path: string,
  dealerId: string,
  customerId: string,
): boolean {
  const prefix = `${dealerId}/${customerId}/licence-`;
  return (
    path.startsWith(prefix) &&
    /^\d{10,16}\.(webp|jpg)$/.test(path.slice(prefix.length))
  );
}
