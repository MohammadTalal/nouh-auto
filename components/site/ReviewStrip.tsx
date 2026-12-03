"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Review } from "@/lib/db/content";
import { ReviewCard } from "./ReviewList";

// cards in one half of the strip, so a half is wider than any screen and the
// loop never shows a gap
const MIN_CARDS = 8;
// seconds for one card to pass: slow and the same speed for any number of reviews
const SECONDS_PER_CARD = 8;

// The home page reviews glide right to left without end (CSS transform only).
// The set is repeated so the end joins the start; only the first copy reaches
// screen readers and the keyboard. The pointer over it, or a touch on it,
// pauses the strip; a touch outside starts it again. With reduced motion it is
// a still row to scroll by hand, without the copies.
export function ReviewStrip({
  reviews,
  googleUrl,
}: {
  reviews: Review[];
  googleUrl: string | null;
}) {
  const strip = useRef<HTMLDivElement>(null);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!touched) return;
    const release = (event: PointerEvent) => {
      if (!strip.current?.contains(event.target as Node)) setTouched(false);
    };
    document.addEventListener("pointerdown", release);
    return () => document.removeEventListener("pointerdown", release);
  }, [touched]);

  const sets = Math.max(1, Math.ceil(MIN_CARDS / reviews.length));
  const half = Array.from({ length: sets }, () => reviews).flat();
  const cards = [...half, ...half];

  return (
    <div
      ref={strip}
      data-review-strip
      data-paused={touched ? "" : undefined}
      onPointerDown={(event) => {
        if (event.pointerType !== "mouse") setTouched(true);
      }}
      className="-mx-4 snap-x overflow-x-auto px-4 pb-2"
      style={
        {
          "--marquee-seconds": `${half.length * SECONDS_PER_CARD}s`,
        } as CSSProperties
      }
    >
      <ul data-review-strip-track className="flex w-max">
        {cards.map((review, at) => {
          const copy = at >= reviews.length;
          return (
            <li
              key={`${review.id}-${at}`}
              data-marquee-copy={copy ? "" : undefined}
              aria-hidden={copy || undefined}
              // spacing on each card, not a gap, so half the row is exactly one set
              className="flex w-72 shrink-0 snap-start pr-4 sm:w-80 sm:pr-6"
            >
              <ReviewCard
                review={review}
                googleUrl={googleUrl}
                readMore
                focusable={!copy}
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
