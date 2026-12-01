// The platform's own hero photos and videos, shipped in public/library.
// Sources and licence: docs/library-credits.md.

import { publicFileUrl } from "./urls";
import { videoRefPath } from "./video-rules";

export type LibraryItem = { id: string; label: string };

export const HERO_PHOTOS: LibraryItem[] = [
  { id: "suv-row", label: "Row of SUVs" },
  { id: "car-row-trees", label: "Long row of cars" },
  { id: "white-cars-skyline", label: "Cars with a city skyline" },
  { id: "suv-lot", label: "Full lot, close up" },
  { id: "colourful-lot", label: "Colourful lot from above" },
  { id: "pickups-aerial", label: "Pickup trucks from above" },
  { id: "evening-lot", label: "Quiet lot in the evening" },
  { id: "open-highway", label: "Open highway" },
];

export const HERO_VIDEOS: LibraryItem[] = [
  { id: "dark-car", label: "Dark car, close up" },
  { id: "red-car-garage", label: "Red car in a garage" },
  { id: "sports-cars-hall", label: "Sports cars in a hall" },
  { id: "white-sports-car", label: "White sports car, front view" },
];

export const heroPhotoUrl = (id: string) => `/library/photos/${id}.webp`;
export const heroVideoUrl = (id: string) => `/library/videos/${id}.mp4`;
// a small picture of a library photo or video, for the pickers
export const libraryThumbUrl = (kind: "photos" | "videos", id: string) =>
  `/library/${kind}/${id}-thumb.webp`;

// the library video a saved value points to, if any
export function libraryVideoId(value: string | null | undefined) {
  return HERO_VIDEOS.find((item) => heroVideoUrl(item.id) === value)?.id;
}

// true when a link points at a video file, not at a web page about a video
export function looksLikeVideoFile(value: string): boolean {
  if (!URL.canParse(value)) return false;
  return /\.(mp4|webm|m4v|mov)$/i.test(new URL(value).pathname);
}

// A hero video the page may play: the dealer's own https link, an uploaded video, or a library
// video, which brings its own first frame as the poster.
export function heroVideo(
  value: string | null,
): { src: string; poster: string | null } | null {
  if (!value) return null;
  const id = libraryVideoId(value);
  if (id) return { src: value, poster: `/library/videos/${id}.webp` };
  // one of the dealer's own uploaded videos
  const uploaded = publicFileUrl("dealer-videos", videoRefPath(value));
  if (uploaded) return { src: uploaded, poster: null };
  return value.startsWith("https://") ? { src: value, poster: null } : null;
}
