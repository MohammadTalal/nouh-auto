"use client";

import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import {
  Children,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { cn } from "@/lib/utils";

// A row of cards that slides with arrows, dots, swipe or the keyboard
// (SPEC 27.1). The browser's own scrolling does the work, so it also works
// before the script loads. With autoPlay it turns the page every few seconds;
// it stops while the pointer or focus is on it, after Pause, in a hidden tab,
// and never moves by itself with reduced motion.
const AUTO_PLAY_MS = 5000;
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

export function Carousel({
  label,
  itemClassName,
  autoPlay = false,
  children,
}: {
  label: string;
  // the width of one card, for example "basis-full sm:basis-1/2 lg:basis-1/3"
  itemClassName: string;
  autoPlay?: boolean;
  children: React.ReactNode;
}) {
  const track = useRef<HTMLUListElement>(null);
  const items = Children.toArray(children);
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState(1);
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const reduceMotion = useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => true,
  );
  const playing = autoPlay && !reduceMotion && !paused && pages > 1;

  useEffect(() => {
    const node = track.current;
    if (!node) return;
    const measure = () => {
      const count = Math.max(
        1,
        Math.ceil(node.scrollWidth / node.clientWidth - 0.05),
      );
      setPages(count);
      setPage(Math.round(node.scrollLeft / Math.max(1, node.clientWidth)));
    };
    measure();
    node.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      node.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, [items.length]);

  const go = (to: number) => {
    const node = track.current;
    if (!node) return;
    node.scrollTo({
      left: Math.max(0, Math.min(to, pages - 1)) * node.clientWidth,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  // the timer starts again after every page change, so a swipe or a click
  // gets a full wait before the next turn; after the last page, back to the first
  useEffect(() => {
    if (!playing || held) return;
    const timer = window.setTimeout(() => {
      const node = track.current;
      if (!node || document.hidden) return;
      node.scrollTo({
        left: (page >= pages - 1 ? 0 : page + 1) * node.clientWidth,
        behavior: "smooth",
      });
    }, AUTO_PLAY_MS);
    return () => window.clearTimeout(timer);
  }, [playing, held, page, pages]);

  const arrow =
    "absolute top-1/2 z-10 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white transition-opacity hover:bg-black/75 disabled:pointer-events-none disabled:opacity-0";

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      className="relative"
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setHeld(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") go(page + 1);
        if (event.key === "ArrowLeft") go(page - 1);
      }}
    >
      <ul
        ref={track}
        className="-mx-2 flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] motion-reduce:scroll-auto [&::-webkit-scrollbar]:hidden"
      >
        {items.map((item, at) => (
          <li
            key={at}
            aria-roledescription="slide"
            aria-label={`${at + 1} of ${items.length}`}
            className={cn("flex shrink-0 snap-start px-2", itemClassName)}
          >
            {item}
          </li>
        ))}
      </ul>
      {pages > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous"
            disabled={page === 0}
            onClick={() => go(page - 1)}
            className={cn(arrow, "-left-3 sm:-left-5")}
          >
            <ChevronLeft aria-hidden className="size-6" />
          </button>
          <button
            type="button"
            aria-label="Next"
            disabled={page >= pages - 1}
            onClick={() => go(page + 1)}
            className={cn(arrow, "-right-3 sm:-right-5")}
          >
            <ChevronRight aria-hidden className="size-6" />
          </button>
          <div className="mt-4 flex items-center justify-center gap-1">
            {autoPlay && !reduceMotion && (
              <button
                type="button"
                aria-label={paused ? "Play" : "Pause"}
                onClick={() => setPaused(!paused)}
                className="flex size-11 items-center justify-center opacity-70 hover:opacity-100"
              >
                {paused ? (
                  <Play aria-hidden className="size-4" />
                ) : (
                  <Pause aria-hidden className="size-4" />
                )}
              </button>
            )}
            {Array.from({ length: pages }, (_, at) => (
              <button
                key={at}
                type="button"
                aria-label={`Show page ${at + 1} of ${pages}`}
                aria-current={at === page ? "true" : undefined}
                onClick={() => go(at)}
                className="flex size-11 items-center justify-center"
              >
                <span
                  aria-hidden
                  className={cn(
                    "block h-2 rounded-full transition-all",
                    at === page ? "w-6 bg-brand" : "w-2 bg-current opacity-40",
                  )}
                />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
