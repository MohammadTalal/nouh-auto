// The slideshow at the top of the home page: which photos and videos may be in
// it, how they are saved, and how a saved entry becomes something to show.
import { HERO_PHOTOS, heroPhotoUrl, heroVideo } from "./library";
import { publicFileUrl } from "./urls";

export const MAX_SLIDES = 6;
export const MAX_OWN_PHOTOS = 7;
export const SLIDE_SECONDS = [4, 6, 8, 10] as const;
export const DEFAULT_SLIDE_SECONDS = 6;

const PHOTO_PREFIX = "/dealer-assets/";
const PHOTO_PATH = /^[0-9a-f-]{36}\/slide-\d{10,16}\.(webp|jpg|png)$/;

// what the slideshow holds for one of the dealer's own photos: a reference, not a full address
export const slidePhotoRef = (path: string) => `${PHOTO_PREFIX}${path}`;

// the storage path a saved photo reference points to, or null when it is not one
export function slidePhotoPath(
  value: string | null | undefined,
): string | null {
  if (!value?.startsWith(PHOTO_PREFIX)) return null;
  const path = value.slice(PHOTO_PREFIX.length);
  return PHOTO_PATH.test(path) ? path : null;
}

export type Slide = {
  kind: "photo" | "video";
  src: string;
  poster: string | null;
};

// One saved entry as something to show, or null when it is not allowed. A slide
// is a library photo or video, or one of the dealer's own uploads: never a link.
export function resolveSlide(ref: string): Slide | null {
  if (HERO_PHOTOS.some((item) => heroPhotoUrl(item.id) === ref)) {
    return { kind: "photo", src: ref, poster: null };
  }
  const own = publicFileUrl("dealer-assets", slidePhotoPath(ref));
  if (own) return { kind: "photo", src: own, poster: null };
  if (ref.startsWith("https://")) return null;
  const video = heroVideo(ref);
  return video ? { kind: "video", ...video } : null;
}

export function resolveSlides(refs: string[] | undefined): Slide[] {
  return (refs ?? [])
    .map(resolveSlide)
    .filter((slide): slide is Slide => slide !== null);
}
