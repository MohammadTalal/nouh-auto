// Limits and checks for a dealer's own background videos; safe on server and browser.

export const MAX_DEALER_VIDEOS = 7;
export const MAX_VIDEO_BYTES = 20 * 1024 * 1024; // matches the bucket's limit
export const VIDEO_TYPES: Record<string, string> = {
  "video/mp4": "mp4",
  "video/webm": "webm",
};
export const VIDEO_ACCEPT = Object.keys(VIDEO_TYPES).join(",");

// where a new video goes: the dealer's folder, with a name that is never reused
export function dealerVideoPath(dealerId: string, ext: string): string {
  return `${dealerId}/hero-${Date.now()}.${ext}`;
}

// true when a path the browser sent really is one of this dealer's videos
export function isDealerVideoPath(path: string, dealerId: string): boolean {
  const prefix = `${dealerId}/hero-`;
  return (
    path.startsWith(prefix) &&
    /^\d{10,16}\.(mp4|webm)$/.test(path.slice(prefix.length))
  );
}

export type VideoProblem = "type" | "size";

// why a file cannot be used, or null when it is fine
export function videoProblem(file: {
  type: string;
  size: number;
}): VideoProblem | null {
  if (!VIDEO_TYPES[file.type]) return "type";
  if (file.size > MAX_VIDEO_BYTES) return "size";
  return null;
}

const REF_PREFIX = "/dealer-videos/";
const REF_PATH = /^[0-9a-f-]{36}\/hero-\d{10,16}\.(mp4|webm)$/;

// what hero_video_url holds for an uploaded video: a reference, not a full address
export const videoRef = (path: string) => `${REF_PREFIX}${path}`;

// the storage path a saved reference points to, or null when it is not one
export function videoRefPath(value: string | null | undefined): string | null {
  if (!value?.startsWith(REF_PREFIX)) return null;
  const path = value.slice(REF_PREFIX.length);
  return REF_PATH.test(path) ? path : null;
}
