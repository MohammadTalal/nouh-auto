"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  HERO_VIDEOS,
  heroVideoUrl,
  libraryThumbUrl,
  libraryVideoId,
  looksLikeVideoFile,
} from "@/lib/storage/library";

const tile =
  "flex flex-col gap-1.5 rounded-lg border p-2 text-left text-sm hover:border-foreground aria-pressed:border-foreground aria-pressed:ring-2 aria-pressed:ring-ring";
const blank =
  "flex aspect-video items-center justify-center rounded bg-muted text-xs text-muted-foreground";

// the moving background of the home page: none, one from the library, or the dealer's own link
export function HeroVideoPicker({ value }: { value: string | null }) {
  const [video, setVideo] = useState(value ?? "");
  const [own, setOwn] = useState(Boolean(value) && !libraryVideoId(value));

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="text-sm font-medium">Moving background</legend>
      <p className="text-sm text-muted-foreground">
        A short silent video that plays behind your headline. It replaces the
        hero image.
      </p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <button
          type="button"
          aria-pressed={!own && video === ""}
          onClick={() => {
            setOwn(false);
            setVideo("");
          }}
          className={tile}
        >
          <span className={blank}>No video</span>
          <span>None</span>
        </button>
        {HERO_VIDEOS.map((item) => {
          const url = heroVideoUrl(item.id);
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={!own && video === url}
              onClick={() => {
                setOwn(false);
                setVideo(url);
              }}
              className={tile}
            >
              <img
                src={libraryThumbUrl("videos", item.id)}
                alt=""
                width={480}
                height={270}
                loading="lazy"
                className="aspect-video w-full rounded object-cover"
              />
              <span>{item.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          aria-pressed={own}
          onClick={() => {
            setOwn(true);
            setVideo(libraryVideoId(video) ? "" : video);
          }}
          className={tile}
        >
          <span className={blank}>https://</span>
          <span>My own video link</span>
        </button>
      </div>

      {own ? (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="heroVideoUrl">Hero video link</Label>
          <Input
            id="heroVideoUrl"
            name="heroVideoUrl"
            value={video}
            onChange={(event) => setVideo(event.target.value)}
            placeholder="https://"
            className="h-11"
          />
          <p className="text-xs text-muted-foreground">
            A direct link to a video file, ending in .mp4 or .webm. A link to a
            web page that shows a video (Pexels, YouTube and so on) will not
            play.
          </p>
          {video.trim() !== "" && !looksLikeVideoFile(video.trim()) && (
            <p role="alert" className="text-sm text-destructive">
              This looks like a web page, not a video file, so it will not play.
              Use a link that ends in .mp4 or .webm.
            </p>
          )}
        </div>
      ) : (
        <input type="hidden" name="heroVideoUrl" value={video} />
      )}
    </fieldset>
  );
}
