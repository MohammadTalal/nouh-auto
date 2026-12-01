import "server-only";
import type { SessionClient } from "@/lib/supabase/session";
import { isDealerAssetPath } from "./paths";
import type { Bucket } from "./urls";
import { isDealerVideoPath } from "./video-rules";

// deletes files as the logged-in user; storage policies limit it to their dealer
export async function removeFiles(
  supabase: SessionClient,
  bucket: Bucket,
  paths: string[],
): Promise<void> {
  if (paths.length === 0) return;
  await supabase.storage.from(bucket).remove(paths);
}

// true when every given file exists in the folder
export async function filesExist(
  supabase: SessionClient,
  bucket: Bucket,
  folder: string,
  names: string[],
): Promise<boolean> {
  const { data } = await supabase.storage
    .from(bucket)
    .list(folder, { limit: 200 });
  const found = new Set((data ?? []).map((file) => file.name));
  return names.every((name) => found.has(name));
}

// the dealer's own background videos, newest first
export async function listDealerVideos(
  supabase: SessionClient,
  dealerId: string,
): Promise<string[]> {
  const { data } = await supabase.storage
    .from("dealer-videos")
    .list(dealerId, { limit: 100 });
  return (data ?? [])
    .map((file) => `${dealerId}/${file.name}`)
    .filter((path) => isDealerVideoPath(path, dealerId))
    .sort()
    .reverse();
}

// the dealer's own slideshow photos, newest first
export async function listDealerSlides(
  supabase: SessionClient,
  dealerId: string,
): Promise<string[]> {
  const { data } = await supabase.storage
    .from("dealer-assets")
    .list(dealerId, { limit: 200 });
  return (data ?? [])
    .map((file) => `${dealerId}/${file.name}`)
    .filter((path) => isDealerAssetPath(path, dealerId, "slide"))
    .sort()
    .reverse();
}
