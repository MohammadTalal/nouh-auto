// Browser only: uploads a logo, favicon, hero image or team photo.
import { browserClient } from "@/lib/supabase/browser";
import { dealerAssetPath, type AssetKind } from "./paths";
import { resizeTo } from "./resize";

const AS_IS: Record<string, string> = {
  "image/png": "png",
  "image/svg+xml": "svg",
  "image/webp": "webp",
  "image/jpeg": "jpg",
};
const RESIZE: Partial<Record<AssetKind, number>> = {
  hero: 1920,
  slide: 1920,
  about: 1920,
  team: 480,
};

// returns the stored path; throws "unsupported" for a file type we cannot use
export async function uploadDealerAsset(
  dealerId: string,
  kind: AssetKind,
  file: File,
  memberId?: string,
): Promise<string> {
  let blob: Blob = file;
  let ext = AS_IS[file.type];
  const longestSide = RESIZE[kind];

  if (longestSide) {
    const resized = await resizeTo(file, longestSide);
    blob = resized.blob;
    ext = resized.ext;
  }
  if (!ext) throw new Error("unsupported");

  const path = dealerAssetPath(dealerId, kind, ext, memberId);
  const { error } = await browserClient()
    .storage.from("dealer-assets")
    .upload(path, blob, {
      contentType: longestSide
        ? ext === "webp"
          ? "image/webp"
          : "image/jpeg"
        : file.type,
      cacheControl: "31536000",
    });
  if (error) throw new Error(error.message);
  return path;
}
