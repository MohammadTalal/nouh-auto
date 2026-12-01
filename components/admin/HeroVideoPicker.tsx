"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ActionResult } from "@/lib/action-result";
import {
  HERO_VIDEOS,
  heroVideoUrl,
  libraryThumbUrl,
  libraryVideoId,
  looksLikeVideoFile,
} from "@/lib/storage/library";
import { publicFileUrl } from "@/lib/storage/urls";
import {
  MAX_DEALER_VIDEOS,
  MAX_VIDEO_BYTES,
  VIDEO_ACCEPT,
  videoProblem,
  videoRef,
} from "@/lib/storage/video-rules";
import { uploadDealerVideo } from "@/lib/storage/videos";

const tile =
  "flex w-full flex-col gap-1.5 rounded-lg border p-2 text-left text-sm hover:border-foreground aria-pressed:border-foreground aria-pressed:ring-2 aria-pressed:ring-ring";
const blank =
  "flex aspect-video items-center justify-center rounded bg-muted text-xs text-muted-foreground";
const smallButton =
  "min-h-11 rounded-lg border px-3 text-sm hover:bg-muted disabled:opacity-60";
const MAX_MB = MAX_VIDEO_BYTES / 1024 / 1024;

type Props = {
  value: string | null;
  dealerId: string;
  // the storage paths of the dealer's own uploaded videos, newest first
  uploads: string[];
  remove: (path: string) => Promise<ActionResult>;
};

// the moving background of the home page: none, one from the library, an uploaded one, or a link
export function HeroVideoPicker({ value, dealerId, uploads, remove }: Props) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [video, setVideo] = useState(value ?? "");
  const isUpload = (saved: string) =>
    uploads.some((path) => videoRef(path) === saved);
  const [own, setOwn] = useState(
    Boolean(value) && !libraryVideoId(value) && !isUpload(value ?? ""),
  );
  const [note, setNote] = useState<{ text: string; bad: boolean } | null>(null);
  const full = uploads.length >= MAX_DEALER_VIDEOS;

  const pick = (url: string) => {
    setOwn(false);
    setVideo(url);
  };

  const upload = (file: File | undefined) => {
    if (!file) return;
    const problem = videoProblem(file);
    if (problem) {
      setNote({
        bad: true,
        text:
          problem === "type"
            ? "Use an MP4 or WebM video file."
            : `That video is too large. The limit is ${MAX_MB} MB.`,
      });
      return;
    }
    startTransition(async () => {
      try {
        pick(videoRef(await uploadDealerVideo(dealerId, file)));
        setNote({
          bad: false,
          text: "Uploaded and selected. Press Save to put it on your site.",
        });
        router.refresh();
      } catch {
        setNote({ bad: true, text: "Upload failed. Please try again." });
      }
      if (input.current) input.current.value = "";
    });
  };

  const discard = (path: string) =>
    startTransition(async () => {
      const result = await remove(path);
      if (!result.ok) return setNote({ bad: true, text: result.error });
      if (video === videoRef(path)) setVideo("");
      setNote({ bad: false, text: "Video deleted." });
      router.refresh();
    });

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="text-sm font-medium">Moving background</legend>
      <p className="text-sm text-muted-foreground">
        A short silent video that plays behind your headline. It replaces the
        hero image.
      </p>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <li>
          <button
            type="button"
            aria-pressed={!own && video === ""}
            onClick={() => pick("")}
            className={tile}
          >
            <span className={blank}>No video</span>
            <span>None</span>
          </button>
        </li>
        {HERO_VIDEOS.map((item) => {
          const url = heroVideoUrl(item.id);
          return (
            <li key={item.id}>
              <button
                type="button"
                aria-pressed={!own && video === url}
                onClick={() => pick(url)}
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
            </li>
          );
        })}
        {uploads.map((path, index) => (
          <li key={path} className="flex flex-col gap-1">
            <button
              type="button"
              aria-pressed={!own && video === videoRef(path)}
              onClick={() => pick(videoRef(path))}
              className={tile}
            >
              <video
                src={publicFileUrl("dealer-videos", path) ?? undefined}
                muted
                playsInline
                preload="metadata"
                className="aspect-video w-full rounded bg-muted object-cover"
              />
              <span>My video {index + 1}</span>
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => discard(path)}
              className={smallButton}
            >
              Delete my video {index + 1}
            </button>
          </li>
        ))}
        <li>
          <button
            type="button"
            aria-pressed={own}
            onClick={() => {
              setOwn(true);
              setVideo(libraryVideoId(video) || isUpload(video) ? "" : video);
            }}
            className={tile}
          >
            <span className={blank}>https://</span>
            <span>My own video link</span>
          </button>
        </li>
      </ul>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={pending || full}
          onClick={() => input.current?.click()}
          className={smallButton}
        >
          {pending ? "Working…" : "Upload a video"}
        </button>
        <p className="text-xs text-muted-foreground">
          {uploads.length} of {MAX_DEALER_VIDEOS} uploaded. MP4 or WebM, up to{" "}
          {MAX_MB} MB each. Short clips of 5 to 15 seconds work best.
          {full && " Delete one to upload another."}
        </p>
        <input
          ref={input}
          type="file"
          accept={VIDEO_ACCEPT}
          className="sr-only"
          aria-label="Choose a video to upload"
          onChange={(event) => upload(event.target.files?.[0])}
        />
      </div>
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
