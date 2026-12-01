"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { HomeSections } from "@/lib/validation/dealer-settings";

const LABELS: Record<HomeSections[number]["key"], string> = {
  hero: "Top section (big photo, headline and quick search)",
  highlights: "Reasons to buy (pricing, financing, trade-in, test drive)",
  bodyStyles: "Search by body style",
  featured: "Featured cars (then your newest cars, up to 6)",
  about: "About text",
  reviews: "Reviews",
  location: "Map and hours",
  contact: "Contact strip",
};

// order and on/off switches for the home page sections (SPEC 12)
export function SectionOrder({ sections }: { sections: HomeSections }) {
  const [items, setItems] = useState(sections);

  const change = (key: string, patch: Partial<HomeSections[number]>) =>
    setItems(
      items.map((item) => (item.key === key ? { ...item, ...patch } : item)),
    );

  const move = (index: number, step: -1 | 1) => {
    const next = [...items];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    setItems(next);
  };

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 font-medium">Home page sections</legend>
      <input type="hidden" name="homeSections" value={JSON.stringify(items)} />
      {items.map((section, index) => (
        <div
          key={section.key}
          className="flex flex-wrap items-center gap-2 rounded-lg border p-2"
        >
          <label className="flex min-h-11 flex-1 items-center gap-3 text-sm">
            <input
              type="checkbox"
              className="size-5"
              checked={section.enabled}
              onChange={(event) =>
                change(section.key, { enabled: event.target.checked })
              }
            />
            {LABELS[section.key]}
          </label>
          <Button
            type="button"
            variant="outline"
            className="size-11"
            aria-label={`Move ${LABELS[section.key]} up`}
            disabled={index === 0}
            onClick={() => move(index, -1)}
          >
            <ArrowUp aria-hidden />
          </Button>
          <Button
            type="button"
            variant="outline"
            className="size-11"
            aria-label={`Move ${LABELS[section.key]} down`}
            disabled={index === items.length - 1}
            onClick={() => move(index, 1)}
          >
            <ArrowDown aria-hidden />
          </Button>
          {/* the top section has its own photo, so it has no background colour */}
          {section.key !== "hero" && (
            <div className="flex w-full flex-wrap items-center gap-3 pl-8 text-sm">
              <label className="flex min-h-11 items-center gap-2">
                <input
                  type="checkbox"
                  className="size-5"
                  checked={Boolean(section.background)}
                  onChange={(event) =>
                    change(section.key, {
                      background: event.target.checked ? "#1f2937" : undefined,
                    })
                  }
                />
                Own background colour
              </label>
              {section.background && (
                <input
                  type="color"
                  aria-label={`Background colour of ${LABELS[section.key]}`}
                  value={section.background}
                  onChange={(event) =>
                    change(section.key, { background: event.target.value })
                  }
                  className="h-11 w-14 rounded border"
                />
              )}
            </div>
          )}
        </div>
      ))}
    </fieldset>
  );
}
