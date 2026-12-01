"use client";

import { useLayoutEffect } from "react";

// home page sections, and car cards that are not inside one
const TARGETS =
  "main > section:not([data-hero]), main > [data-section-bg], main article";

// Sections and car cards fade and slide in as they scroll into view (Settings,
// Branding, Motion). Only the public site renders this; the CSS in globals.css
// does nothing for a visitor who asked their device for reduced motion.
export function MotionReveal() {
  useLayoutEffect(() => {
    const site = document.getElementById("content")?.parentElement;
    if (!site || !("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.setAttribute("data-shown", "");
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );

    const mark = () => {
      for (const node of site.querySelectorAll<HTMLElement>(TARGETS)) {
        if (node.hasAttribute("data-reveal")) continue;
        // a card inside a section that moves already moves with it
        if (node.parentElement?.closest("[data-reveal]")) continue;
        node.setAttribute("data-reveal", "");
        // what is on screen now shows at once, so nothing flickers
        const box = node.getBoundingClientRect();
        if (box.top < window.innerHeight && box.bottom > 0) {
          node.setAttribute("data-shown", "");
        } else {
          observer.observe(node);
        }
      }
    };

    mark();
    site.classList.add("reveal-ready");
    // new pages and new cars (filters, paging) join in as they arrive
    const watcher = new MutationObserver(mark);
    watcher.observe(document.getElementById("content")!, {
      childList: true,
      subtree: true,
    });
    return () => {
      watcher.disconnect();
      observer.disconnect();
      site.classList.remove("reveal-ready");
    };
  }, []);

  return null;
}
