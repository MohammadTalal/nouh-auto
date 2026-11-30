// Browser only: uploads files straight to storage with the user's session.
import { browserClient } from "@/lib/supabase/browser";
import { vehiclePhotoPaths } from "./paths";
import type { ResizedPhoto } from "./resize";

const ONE_YEAR_SECONDS = "31536000";

// uploads the full and thumbnail files of one photo; throws when either fails
export async function uploadVehiclePhoto(
  dealerId: string,
  vehicleId: string,
  photoId: string,
  photo: ResizedPhoto,
  onStep: () => void,
): Promise<void> {
  const paths = vehiclePhotoPaths(dealerId, vehicleId, photoId, photo.ext);
  const bucket = browserClient().storage.from("vehicle-photos");
  const contentType = photo.ext === "webp" ? "image/webp" : "image/jpeg";

  for (const [path, file] of [
    [paths.full, photo.full],
    [paths.thumb, photo.thumb],
  ] as const) {
    const { error } = await bucket.upload(path, file, {
      contentType,
      cacheControl: ONE_YEAR_SECONDS,
      upsert: true,
    });
    if (error) throw new Error(error.message);
    onStep();
  }
}
