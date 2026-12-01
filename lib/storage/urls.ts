export type Bucket = "vehicle-photos" | "dealer-assets" | "dealer-videos";

// builds the public URL of a stored file, or null when there is no path
export function publicFileUrl(
  bucket: Bucket,
  path: string | null,
): string | null {
  if (!path) return null;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${bucket}/${path}`;
}
