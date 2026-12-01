"use client";

import { useEffect, useState, type CSSProperties } from "react";
import type { Slide } from "@/lib/storage/slides";
import { cn } from "@/lib/utils";

type Props = {
  slides: Slide[];
  // how long a photo stays; a video plays to its end
  seconds: number;
  className: string;
  style?: CSSProperties;
};

const LONGEST_VIDEO_MS = 30_000;

// Photos and videos behind the home page headline, one after another with a
// soft fade. It stays on the first one for a visitor who asked for less motion.
export function HeroSlideshow({ slides, seconds, className, style }: Props) {
  const [index, setIndex] = useState(0);
  const count = slides.length;
  const current = slides[index];

  useEffect(() => {
    if (count < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // a video moves on when it ends; the timer is only a backstop for it
    const wait = current.kind === "photo" ? seconds * 1000 : LONGEST_VIDEO_MS;
    const timer = setTimeout(() => setIndex((at) => (at + 1) % count), wait);
    return () => clearTimeout(timer);
  }, [index, count, seconds, current.kind]);

  const previous = (index - 1 + count) % count;
  const next = (index + 1) % count;

  return (
    <>
      {slides.map((slide, at) => {
        const active = at === index;
        // only the slide on screen and its neighbours are in the page
        if (!active && at !== previous && at !== next) return null;
        const classes = cn(
          className,
          "transition-opacity duration-1000",
          active ? "opacity-100" : "opacity-0",
        );
        if (slide.kind === "video") {
          // a video that is not on screen does not load or play
          if (!active) return null;
          return (
            <video
              key={`${at}-${slide.src}`}
              src={slide.src}
              poster={slide.poster ?? undefined}
              autoPlay
              muted
              playsInline
              loop={count < 2}
              aria-hidden
              onEnded={() => setIndex((now) => (now + 1) % count)}
              style={style}
              className={classes}
            />
          );
        }
        return (
          <img
            key={`${at}-${slide.src}`}
            src={slide.src}
            alt=""
            width={1920}
            height={1080}
            fetchPriority={at === 0 ? "high" : undefined}
            loading={at === 0 ? undefined : "lazy"}
            style={style}
            className={classes}
          />
        );
      })}
    </>
  );
}
