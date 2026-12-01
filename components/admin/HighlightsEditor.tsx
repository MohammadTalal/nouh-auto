"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import {
  HIGHLIGHT_ICONS,
  HIGHLIGHT_LINKS,
  MAX_HIGHLIGHTS,
  type Highlight,
} from "@/lib/validation/dealer-settings";

const ICON_LABELS: Record<(typeof HIGHLIGHT_ICONS)[number], string> = {
  tag: "Price tag",
  card: "Bank card",
  repeat: "Exchange arrows",
  key: "Key",
  shield: "Shield",
  star: "Star",
  clock: "Clock",
  wrench: "Wrench",
  truck: "Truck",
  thumb: "Thumbs up",
  badge: "Check badge",
  pin: "Map pin",
  phone: "Phone",
  car: "Car",
};
const LINK_LABELS: Record<(typeof HIGHLIGHT_LINKS)[number], string> = {
  none: "No link",
  inventory: "Inventory",
  financing: "Financing",
  tradeIn: "Trade-in",
  testDrive: "Book a test drive",
  contact: "Contact",
  about: "About",
  reviews: "Reviews",
};
const selectClass =
  "h-11 w-full rounded-lg border border-input bg-background px-3 text-sm";

type Props = {
  // the dealer's own list, or null while the automatic one is used
  saved: Highlight[] | null;
  // the automatic list, used as the starting point
  defaults: Highlight[];
};

// the row of short highlights under the top section: automatic, or the dealer's own
export function HighlightsEditor({ saved, defaults }: Props) {
  const [own, setOwn] = useState(saved !== null);
  const [items, setItems] = useState<Highlight[]>(saved ?? defaults);

  const change = (index: number, patch: Partial<Highlight>) =>
    setItems(
      items.map((item, at) => (at === index ? { ...item, ...patch } : item)),
    );

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="text-sm font-medium">Highlights</legend>
      <p className="text-sm text-muted-foreground">
        The short row of points under the top section.
      </p>
      <label className="flex min-h-11 items-center gap-3 text-sm">
        <input
          type="checkbox"
          className="size-5"
          checked={own}
          onChange={(event) => setOwn(event.target.checked)}
        />
        Write my own highlights
      </label>
      <input
        type="hidden"
        name="highlights"
        value={own ? JSON.stringify(items) : ""}
      />

      {own ? (
        <>
          <ol className="flex flex-col gap-3">
            {items.map((item, index) => (
              <li
                key={index}
                className="grid gap-2 rounded-lg border p-3 sm:grid-cols-2"
              >
                <label className="flex flex-col gap-1 text-sm">
                  Title {index + 1}
                  <Input
                    value={item.title}
                    maxLength={40}
                    onChange={(event) =>
                      change(index, { title: event.target.value })
                    }
                    className="h-11"
                  />
                </label>
                <label className="flex flex-col gap-1 text-sm">
                  Short text {index + 1}
                  <Input
                    value={item.text ?? ""}
                    maxLength={80}
                    onChange={(event) =>
                      change(index, { text: event.target.value })
                    }
                    className="h-11"
                  />
                </label>
                <label className="flex flex-col gap-1 text-sm">
                  Icon {index + 1}
                  <select
                    value={item.icon}
                    onChange={(event) =>
                      change(index, {
                        icon: event.target.value as Highlight["icon"],
                      })
                    }
                    className={selectClass}
                  >
                    {HIGHLIGHT_ICONS.map((icon) => (
                      <option key={icon} value={icon}>
                        {ICON_LABELS[icon]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-sm">
                  Opens {index + 1}
                  <select
                    value={item.link}
                    onChange={(event) =>
                      change(index, {
                        link: event.target.value as Highlight["link"],
                      })
                    }
                    className={selectClass}
                  >
                    {HIGHLIGHT_LINKS.map((link) => (
                      <option key={link} value={link}>
                        {LINK_LABELS[link]}
                      </option>
                    ))}
                  </select>
                </label>
                {items.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setItems(items.filter((_, at) => at !== index))
                    }
                    className="min-h-11 justify-self-start rounded-lg border px-3 text-sm hover:bg-muted"
                  >
                    Remove highlight {index + 1}
                  </button>
                )}
              </li>
            ))}
          </ol>
          {items.length < MAX_HIGHLIGHTS && (
            <button
              type="button"
              onClick={() =>
                setItems([
                  ...items,
                  { icon: "star", title: "", text: "", link: "none" },
                ])
              }
              className="min-h-11 self-start rounded-lg border px-3 text-sm hover:bg-muted"
            >
              Add a highlight
            </button>
          )}
        </>
      ) : (
        <p className="text-sm text-muted-foreground">
          Automatic: {defaults.map((item) => item.title).join(", ")}. These
          follow the pages you switched on in Features.
        </p>
      )}
    </fieldset>
  );
}
