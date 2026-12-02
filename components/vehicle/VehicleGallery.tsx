"use client";

import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { useRef, useState } from "react";
import type { Photo } from "@/lib/db/models";
import { cn } from "@/lib/utils";

type Props = {
  photos: Photo[];
  title: string;
  // wide screens: one large photo and four small ones (SPEC 27.1)
  mosaic?: boolean;
};

const roundButton =
  "flex size-11 items-center justify-center rounded-full bg-background/90 text-foreground shadow";

// swipeable photo viewer with thumbnails and a full-screen view
export function VehicleGallery({ photos, title, mosaic = false }: Props) {
  const track = useRef<HTMLDivElement>(null);
  const fullTrack = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [current, setCurrent] = useState(0);
  const [fullOpen, setFullOpen] = useState(false);

  if (photos.length === 0) {
    return (
      <div className="flex aspect-[4/3] w-full items-center justify-center rounded-lg bg-muted text-muted-foreground">
        Photos coming soon
      </div>
    );
  }

  const scrollTo = (
    element: HTMLDivElement | null,
    index: number,
    smooth = true,
  ) =>
    element?.scrollTo({
      left: index * element.clientWidth,
      behavior: smooth ? "smooth" : "instant",
    });

  const onScroll = (event: React.UIEvent<HTMLDivElement>) => {
    const { scrollLeft, clientWidth } = event.currentTarget;
    if (clientWidth > 0) setCurrent(Math.round(scrollLeft / clientWidth));
  };

  const go = (index: number, element: HTMLDivElement | null) =>
    scrollTo(element, Math.max(0, Math.min(photos.length - 1, index)));

  const openFull = (at = current) => {
    setCurrent(at);
    setFullOpen(true);
    dialog.current?.showModal();
    scrollTo(fullTrack.current, at, false);
  };

  const closeFull = () => {
    dialog.current?.close();
    setFullOpen(false);
    scrollTo(track.current, current, false);
  };

  // the full-size file loads only for the photo on screen and its neighbours
  const slides = (fit: string) =>
    photos.map((photo, index) => (
      <img
        key={photo.id}
        src={Math.abs(index - current) <= 1 ? photo.fullUrl : photo.thumbUrl}
        alt={photo.alt}
        width={photo.width}
        height={photo.height}
        loading={index === 0 ? "eager" : "lazy"}
        fetchPriority={index === 0 ? "high" : "auto"}
        className={cn("w-full shrink-0 snap-center", fit)}
      />
    ));

  const arrows = (full: boolean) =>
    photos.length > 1 && (
      <>
        <button
          type="button"
          aria-label="Previous photo"
          disabled={current === 0}
          onClick={() =>
            go(current - 1, full ? fullTrack.current : track.current)
          }
          className={cn(
            roundButton,
            "absolute top-1/2 left-2 -translate-y-1/2 disabled:opacity-40",
          )}
        >
          <ChevronLeft aria-hidden />
        </button>
        <button
          type="button"
          aria-label="Next photo"
          disabled={current === photos.length - 1}
          onClick={() =>
            go(current + 1, full ? fullTrack.current : track.current)
          }
          className={cn(
            roundButton,
            "absolute top-1/2 right-2 -translate-y-1/2 disabled:opacity-40",
          )}
        >
          <ChevronRight aria-hidden />
        </button>
      </>
    );

  const trackClass =
    "flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]";

  const grid = mosaic && photos.length >= 3;

  return (
    <div className="flex flex-col gap-2">
      {grid && (
        <ul
          aria-label={`Photos of ${title}`}
          // light boxes, so a photo with its own text or frame shows in full
          className="light hidden grid-cols-4 grid-rows-2 gap-1 bg-background md:grid"
        >
          {photos.slice(0, 5).map((photo, index) => (
            <li
              key={photo.id}
              className={cn(index === 0 && "col-span-2 row-span-2")}
            >
              <button
                type="button"
                aria-label={`Open photo ${index + 1} of ${photos.length} full screen`}
                onClick={() => openFull(index)}
                className="relative block size-full overflow-hidden bg-muted"
              >
                <img
                  src={index === 0 ? photo.fullUrl : photo.thumbUrl}
                  alt={photo.alt}
                  width={photo.width}
                  height={photo.height}
                  loading={index === 0 ? "eager" : "lazy"}
                  fetchPriority={index === 0 ? "high" : "auto"}
                  className="aspect-[4/3] size-full object-contain transition-opacity hover:opacity-90"
                />
                {index === 4 && photos.length > 5 && (
                  <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-lg font-semibold text-white">
                    +{photos.length - 5} photos
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
      <div
        className={cn(
          "relative overflow-hidden rounded-lg bg-muted",
          grid && "md:hidden",
        )}
      >
        <div
          ref={track}
          onScroll={fullOpen ? undefined : onScroll}
          className={trackClass}
          aria-label={`Photos of ${title}`}
        >
          {slides("aspect-[4/3] object-cover")}
        </div>
        {arrows(false)}
        <button
          type="button"
          aria-label="View photos full screen"
          onClick={() => openFull()}
          className={cn(roundButton, "absolute right-2 bottom-2")}
        >
          <Expand aria-hidden className="size-5" />
        </button>
        <p className="absolute bottom-2 left-2 rounded bg-background/90 px-2 py-1 text-xs">
          {current + 1} / {photos.length}
        </p>
      </div>

      {photos.length > 1 && (
        <ul
          className={cn("flex gap-2 overflow-x-auto pb-1", grid && "md:hidden")}
        >
          {photos.map((photo, index) => (
            <li key={photo.id} className="shrink-0">
              <button
                type="button"
                aria-label={`Show photo ${index + 1}`}
                aria-current={index === current}
                onClick={() => go(index, track.current)}
                className={cn(
                  "block overflow-hidden rounded border-2",
                  index === current ? "border-brand" : "border-transparent",
                )}
              >
                <img
                  src={photo.thumbUrl}
                  alt=""
                  width={96}
                  height={72}
                  loading="lazy"
                  className="h-[72px] w-24 object-cover"
                />
              </button>
            </li>
          ))}
        </ul>
      )}

      <dialog
        ref={dialog}
        onClose={() => setFullOpen(false)}
        aria-label={`Photos of ${title}, full screen`}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-black p-0 text-white"
      >
        <div className="relative flex h-full items-center">
          <div
            ref={fullTrack}
            onScroll={fullOpen ? onScroll : undefined}
            className={cn(trackClass, "h-full w-full items-center")}
          >
            {fullOpen && slides("max-h-dvh object-contain")}
          </div>
          {arrows(true)}
          <button
            type="button"
            aria-label="Close full screen"
            onClick={closeFull}
            className={cn(roundButton, "absolute top-3 right-3")}
          >
            <X aria-hidden />
          </button>
        </div>
      </dialog>
    </div>
  );
}
