// Browser only: uploads a customer's licence photo to the private bucket.
import { browserClient } from "@/lib/supabase/browser";
import { licencePhotoPath } from "./paths";
import { resizeTo } from "./resize";

export const DOCUMENTS_BUCKET = "customer-documents";
const LONGEST_SIDE = 2000;

// returns the stored path; throws "unsupported" when the browser cannot open the file
export async function uploadLicencePhoto(
  dealerId: string,
  customerId: string,
  file: File,
): Promise<string> {
  const { blob, ext } = await resizeTo(file, LONGEST_SIDE);
  const path = licencePhotoPath(dealerId, customerId, ext);
  const { error } = await browserClient()
    .storage.from(DOCUMENTS_BUCKET)
    .upload(path, blob, {
      contentType: ext === "webp" ? "image/webp" : "image/jpeg",
      // personal data: never kept by a browser or a shared cache
      cacheControl: "no-store",
    });
  if (error) throw new Error("upload failed");
  return path;
}
