"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import type { ActionResult } from "@/lib/action-result";
import { uploadDealerAsset } from "@/lib/storage/assets";
import {
  HERO_PHOTOS,
  HERO_VIDEOS,
  heroPhotoUrl,
  heroVideoUrl,
  libraryThumbUrl,
} from "@/lib/storage/library";
import {
  MAX_OWN_PHOTOS,
  MAX_SLIDES,
  SLIDE_SECONDS,
  slidePhotoRef,
} from "@/lib/storage/slides";
import { publicFileUrl } from "@/lib/storage/urls";
import { videoRef } from "@/lib/storage/video-rules";

const smallButton =
  "min-h-11 rounded-lg border px-3 text-sm hover:bg-muted disabled:opacity-60";

type Props = {
  // the saved slideshow entries, in order; empty when it is off
  saved: string[];
  seconds: number;
  dealerId: string;
  // storage paths of the dealer's own slideshow photos and videos, newest first
  photos: string[];
  videos: string[];
  removePhoto: (path: string) => Promise<ActionResult>;
};

type Tile = { value: string; label: string; thumb: string; video?: boolean };

// Several photos and videos at the top of the home page, shown one after another.
export function HeroSlidesEditor({
  saved,
  seconds,
  dealerId,
  photos,
  videos,
  removePhoto,
}: Props) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [on, setOn] = useState(saved.length > 0);
  const [chosen, setChosen] = useState<string[]>(saved);
  const [note, setNote] = useState<{ text: string; bad: boolean } | null>(null);

  const toggle = (value: string) => {
    if (chosen.includes(value)) {
      setChosen(chosen.filter((item) => item !== value));
    } else if (chosen.length < MAX_SLIDES) {
      setChosen([...chosen, value]);
    } else {
      setNote({ bad: true, text: `Use up to ${MAX_SLIDES} in the slideshow.` });
    }
  };

  const upload = (file: File | undefined) => {
    if (!file) return;
    startTransition(async () => {
      try {
        const path = await uploadDealerAsset(dealerId, "slide", file);
        setChosen((list) =>
          list.length < MAX_SLIDES ? [...list, slidePhotoRef(path)] : list,
        );
        setNote({
          bad: false,
          text: "Photo added. Press Save to put the slideshow on your site.",
        });
        router.refresh();
      } catch (cause) {
        const unsupported =
          cause instanceof Error && cause.message === "unsupported";
        setNote({
          bad: true,
          text: unsupported
            ? "Use a PNG, JPEG or WebP photo."
            : "Upload failed. Please try again.",
        });
      }
      if (input.current) input.current.value = "";
    });
  };

  const discard = (path: string) =>
    startTransition(async () => {
      const result = await removePhoto(path);
      if (!result.ok) return setNote({ bad: true, text: result.error });
      setChosen((list) => list.filter((item) => item !== slidePhotoRef(path)));
      setNote({ bad: false, text: "Photo deleted." });
      router.refresh();
    });

  const groups: Array<{ title: string; tiles: Tile[] }> = [
    {
      title: "My photos",
      tiles: photos.map((path, index) => ({
        value: slidePhotoRef(path),
        label: `My photo ${index + 1}`,
        thumb: publicFileUrl("dealer-assets", path) ?? "",
      })),
    },
    {
      title: "Ready-made photos",
      tiles: HERO_PHOTOS.map((item) => ({
        value: heroPhotoUrl(item.id),
        label: item.label,
        thumb: libraryThumbUrl("photos", item.id),
      })),
    },
    {
      title: "My videos",
      tiles: videos.map((path, index) => ({
        value: videoRef(path),
        label: `My video ${index + 1}`,
        thumb: publicFileUrl("dealer-videos", path) ?? "",
        video: true,
      })),
    },
    {
      title: "Ready-made videos",
      tiles: HERO_VIDEOS.map((item) => ({
        value: heroVideoUrl(item.id),
        label: item.label,
        thumb: libraryThumbUrl("videos", item.id),
      })),
    },
  ];

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="text-sm font-medium">Slideshow</legend>
      <p className="text-sm text-muted-foreground">
        Several photos or videos at the top of the home page, one after another
        with a soft fade.
      </p>
      <label className="flex min-h-11 items-center gap-3 text-sm">
        <input
          type="checkbox"
          className="size-5"
          checked={on}
          onChange={(event) => setOn(event.target.checked)}
        />
        Show a slideshow
      </label>
      <input
        type="hidden"
        name="heroSlides"
        value={on ? JSON.stringify(chosen) : ""}
      />

      {on && (
        <>
          <p className="text-sm text-muted-foreground">
            Click to add or remove. They play in the order of the numbers.{" "}
            {chosen.length} of {MAX_SLIDES} chosen. While the slideshow is on,
            it replaces the single hero image and moving background above.
          </p>

          {groups.map(
            (group) =>
              (group.tiles.length > 0 || group.title === "My photos") && (
                <div key={group.title} className="flex flex-col gap-2">
                  <p className="text-sm font-medium">{group.title}</p>
                  {group.tiles.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                      None yet. Upload photos of your own lot below.
                    </p>
                  )}
                  <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {group.tiles.map((tile, index) => {
                      const order = chosen.indexOf(tile.value) + 1;
                      return (
                        <li key={tile.value} className="flex flex-col gap-1">
                          <button
                            type="button"
                            aria-pressed={order > 0}
                            aria-label={`${order > 0 ? "Remove from" : "Add to"} the slideshow: ${tile.label}`}
                            onClick={() => toggle(tile.value)}
                            className="relative flex w-full flex-col gap-1.5 rounded-lg border p-2 text-left text-xs hover:border-foreground aria-pressed:border-foreground aria-pressed:ring-2 aria-pressed:ring-ring"
                          >
                            {tile.video ? (
                              <video
                                src={tile.thumb}
                                muted
                                playsInline
                                preload="metadata"
                                className="aspect-video w-full rounded bg-muted object-cover"
                              />
                            ) : (
                              <img
                                src={tile.thumb}
                                alt=""
                                width={480}
                                height={270}
                                loading="lazy"
                                className="aspect-video w-full rounded bg-muted object-cover"
                              />
                            )}
                            <span>{tile.label}</span>
                            {order > 0 && (
                              <span className="absolute top-3 left-3 flex size-7 items-center justify-center rounded-full bg-foreground text-sm font-semibold text-background">
                                {order}
                              </span>
                            )}
                          </button>
                          {group.title === "My photos" && (
                            <button
                              type="button"
                              disabled={pending}
                              onClick={() => discard(photos[index])}
                              className={smallButton}
                            >
                              Delete my photo {index + 1}
                            </button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ),
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={pending || photos.length >= MAX_OWN_PHOTOS}
              onClick={() => input.current?.click()}
              className={smallButton}
            >
              {pending ? "Working…" : "Upload a photo"}
            </button>
            <p className="text-xs text-muted-foreground">
              {photos.length} of {MAX_OWN_PHOTOS} photos uploaded. Wide photos
              work best. Upload videos under Moving background, above.
            </p>
            <input
              ref={input}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              aria-label="Choose a slideshow photo to upload"
              onChange={(event) => upload(event.target.files?.[0])}
            />
          </div>

          <label className="flex flex-col gap-1.5 text-sm sm:max-w-xs">
            Seconds each photo stays
            <select
              name="heroSlideSeconds"
              defaultValue={seconds}
              className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm"
            >
              {SLIDE_SECONDS.map((value) => (
                <option key={value} value={value}>
                  {value} seconds
                </option>
              ))}
            </select>
            <span className="text-xs text-muted-foreground">
              A video plays to its end before the next one.
            </span>
          </label>
        </>
      )}
      {note && (
        <p
          role={note.bad ? "alert" : "status"}
          className={
            note.bad
              ? "text-sm text-destructive"
              : "text-sm text-emerald-700 dark:text-emerald-400"
          }
        >
          {note.text}
        </p>
      )}
    </fieldset>
  );
}
