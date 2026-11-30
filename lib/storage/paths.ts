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
