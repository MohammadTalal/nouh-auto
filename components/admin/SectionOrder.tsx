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
          className="flex items-center gap-2 rounded-lg border p-2"
        >
          <label className="flex min-h-11 flex-1 items-center gap-3 text-sm">
            <input
              type="checkbox"
              className="size-5"
              checked={section.enabled}
              onChange={(event) =>
                setItems(
                  items.map((item) =>
                    item.key === section.key
                      ? { ...item, enabled: event.target.checked }
                      : item,
                  ),
                )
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
        </div>
      ))}
    </fieldset>
  );
}
