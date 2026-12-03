"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

// A review's text cut to a few lines, with "Read more" only when it is cut.
export function ReviewText({
  text,
  focusable = true,
}: {
  text: string;
  // false for the hidden copies in the moving strip: clickable, never tabbed to
  focusable?: boolean;
}) {
  const ref = useRef<HTMLQuoteElement>(null);
  const [open, setOpen] = useState(false);
  const [cut, setCut] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node || open) return;
    const check = () => setCut(node.scrollHeight > node.clientHeight + 1);
    const observer = new ResizeObserver(check);
    observer.observe(node);
    return () => observer.disconnect();
  }, [open]);

  return (
    <>
      <blockquote
        ref={ref}
        className={cn("flex-1 whitespace-pre-line", !open && "line-clamp-5")}
      >
        {text}
      </blockquote>
      {(cut || open) && (
        <button
          type="button"
          tabIndex={focusable ? undefined : -1}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="-my-2 min-h-11 self-start font-medium underline"
        >
          {open ? "Show less" : "Read more"}
        </button>
      )}
    </>
  );
}
