"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { readLogoColours } from "@/lib/theme/logo";
import {
  LOOK_GROUPS,
  lookFields,
  type Look,
  type LookFields,
} from "@/lib/theme/looks";
import {
  contrast,
  isDarkColour,
  readableOn,
  resolvePalette,
  suggestPalettes,
  type Palette,
} from "@/lib/theme/palette";
import { previewPart } from "@/lib/theme/preview-parts";
import { cn } from "@/lib/utils";
import type { Theme } from "@/lib/validation/dealer-settings";
import { PaletteThumb, ThemePreview, type PreviewFocus } from "./ThemePreview";

const HEX = /^#[0-9a-fA-F]{6}$/;
const selectClass =
  "h-11 w-full rounded-lg border border-input bg-background px-3 text-sm";
const choiceClass =
  "flex min-h-11 flex-col gap-2 rounded-lg border p-3 text-left text-sm hover:border-foreground aria-pressed:border-foreground aria-pressed:ring-2 aria-pressed:ring-ring";

type Role = keyof Palette;
const ROLES: Array<{ key: Role; name: string; label: string; hint: string }> = [
  {
    key: "primary",
    name: "brand",
    label: "Primary colour",
    hint: "Main buttons, links and key parts.",
  },
  {
    key: "secondary",
    name: "secondary",
    label: "Secondary colour",
    hint: "The footer and supporting parts.",
  },
  {
    key: "accent",
    name: "accent",
    label: "Accent colour",
    hint: "Small highlights and emphasis.",
  },
  {
    key: "background",
    name: "background",
    label: "Background colour",
    hint: "Behind every page and section.",
  },
  {
    key: "neutral",
    name: "neutral",
    label: "Neutral colour",
    hint: "Text, borders and cards.",
  },
];

type Props = {
  theme: Theme;
  logoUrl: string | null;
  // the dealer's top photo, or the first frame of their video
  heroUrl: string | null;
};

// palettes suggested from the logo, five colours to fine-tune, and a live preview
export function BrandingFields({ theme, logoUrl, heroUrl }: Props) {
  const saved = useMemo(() => resolvePalette(theme), [theme]);
  const [colours, setColours] = useState<Palette>(saved);
  const [auto, setAuto] = useState(!theme.brandForeground);
  const [custom, setCustom] = useState(
    theme.brandForeground ?? readableOn(theme.brand),
  );
  const [barText, setBarText] = useState(theme.topBarText ?? "");
  // section colours and motion stay as they are when a ready-made theme is picked
  const [sections, setSections] = useState({
    sectionBackground: theme.sectionBackground,
    sectionColourA: theme.sectionColourA ?? "#111111",
    sectionColourB: theme.sectionColourB ?? "#2a2a2a",
  });
  const [motion, setMotion] = useState(theme.motion);
  const [focus, setFocus] = useState<PreviewFocus | null>(null);
  const [look, setLook] = useState<LookFields>(
    lookFields(theme, isDarkColour(saved.background)),
  );
  const [logoColours, setLogoColours] = useState<string[]>([]);
  const [seed, setSeed] = useState<string | null>(null);

  useEffect(() => {
    if (!logoUrl) return;
    let live = true;
    readLogoColours(logoUrl)
      .then((found) => live && setLogoColours(found))
      .catch(() => live && setLogoColours([]));
    return () => {
      live = false;
    };
  }, [logoUrl]);

  // a half-typed colour keeps the last saved one until it is complete
  const valid = Object.fromEntries(
    ROLES.map(({ key }) => [
      key,
      HEX.test(colours[key]) ? colours[key] : saved[key],
    ]),
  ) as Palette;
  const foreground = auto
    ? readableOn(valid.primary)
    : HEX.test(custom)
      ? custom
      : readableOn(valid.primary);
  const ratio = contrast(valid.primary, foreground);

  const fromLogo = seed === null && logoUrl !== null && logoColours.length > 0;
  const source = fromLogo ? logoColours : [seed ?? saved.primary];
  const sourceKey = source.join();
  const suggestions = useMemo(
    () => suggestPalettes(sourceKey.split(",")),
    [sourceKey],
  );
  const isCurrent = (palette: Palette) =>
    ROLES.every(
      ({ key }) => palette[key].toLowerCase() === valid[key].toLowerCase(),
    );
  const applyPalette = ({
    primary,
    secondary,
    accent,
    background,
    neutral,
  }: Palette) =>
    setColours({ primary, secondary, accent, background, neutral });

  const applyLook = (item: Look) => {
    setLook(
      Object.fromEntries(
        Object.keys(look).map((key) => [key, item[key as keyof LookFields]]),
      ) as LookFields,
    );
    const match = suggestions.find((entry) => entry.name === item.palette);
    if (match) applyPalette(match);
  };

  const preview: Theme = {
    ...theme,
    ...look,
    heroTintOpacity: look.heroTintOpacity ?? undefined,
    heroTextOpacity: look.heroTextOpacity ?? undefined,
    heroSearchOpacity: look.heroSearchOpacity ?? undefined,
    topBarText: barText.trim() || undefined,
    ...sections,
    motion,
    brand: valid.primary,
    brandForeground: foreground,
    secondary: valid.secondary,
    accent: valid.accent,
    background: valid.background,
    neutral: valid.neutral,
    style: isDarkColour(valid.background) ? "dark" : "light",
  };

  return (
    <div className="grid gap-8 xl:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] xl:items-start">
      <div
        // labels in bold so each choice is easy to find
        className="flex min-w-0 flex-col gap-8 [&_[data-slot=label]]:font-semibold"
        // the preview scrolls to, and points out, the part that was just changed
        onChangeCapture={(event) => {
          const part = previewPart(event.target as Element);
          if (part) setFocus((last) => ({ part, tick: (last?.tick ?? 0) + 1 }));
        }}
      >
        <fieldset className="flex flex-col gap-3">
          <legend className="font-medium">Ready-made themes</legend>
          <p className="text-sm text-muted-foreground">
            One click sets the colours, fonts and layout. You can change any
            part after.
          </p>
          {LOOK_GROUPS.map((group) => (
            <div key={group.title} className="flex flex-col gap-2">
              <p className="text-sm">
                <span className="font-semibold">{group.title}</span>{" "}
                <span className="text-muted-foreground">{group.note}</span>
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-2">
                {group.looks.map((item) => (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => applyLook(item)}
                    className={choiceClass}
                  >
                    <span className="font-semibold">{item.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {item.note}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </fieldset>

        <fieldset className="flex flex-col gap-3">
          <legend className="font-medium">Suggested colour palettes</legend>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span>
              {fromLogo
                ? "Made from the colours in your logo:"
                : logoUrl && seed === null
                  ? "Your logo has no strong colour, so these come from your primary colour:"
                  : "Made from your primary colour:"}
            </span>
            {source.map((colour) => (
              <span
                key={colour}
                title={colour}
                style={{ backgroundColor: colour }}
                className="size-5 rounded-full border"
              />
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-2">
            {suggestions.map((palette) => (
              <button
                key={palette.name}
                type="button"
                aria-pressed={isCurrent(palette)}
                onClick={() => applyPalette(palette)}
                className={choiceClass}
              >
                <PaletteThumb palette={palette} />
                <span className="font-semibold">{palette.name}</span>
                <span className="text-xs text-muted-foreground">
                  {palette.note}
                </span>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSeed(valid.primary)}
              className="min-h-11 rounded-lg border px-3 text-sm hover:bg-muted"
            >
              Suggest from my primary colour
            </button>
            {seed !== null && logoColours.length > 0 && (
              <button
                type="button"
                onClick={() => setSeed(null)}
                className="min-h-11 rounded-lg border px-3 text-sm hover:bg-muted"
              >
                Suggest from my logo
              </button>
            )}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-4">
          <legend className="font-medium">Your colours</legend>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
            {ROLES.map(({ key, name, label, hint }) => (
              <div key={key} className="flex flex-col gap-1.5">
                <Label htmlFor={name}>{label}</Label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    aria-label={`Pick the ${label.toLowerCase()}`}
                    value={valid[key]}
                    onChange={(event) =>
                      setColours({ ...colours, [key]: event.target.value })
                    }
                    className="h-11 w-14 rounded border"
                  />
                  <Input
                    id={name}
                    name={name}
                    value={colours[key]}
                    onChange={(event) =>
                      setColours({ ...colours, [key]: event.target.value })
                    }
                    className="h-11"
                  />
                </div>
                <p className="text-xs text-muted-foreground">{hint}</p>
              </div>
            ))}

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="brandForeground">
                Text colour on the primary colour
              </Label>
              <label className="flex min-h-11 items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  name="autoForeground"
                  className="size-5"
                  checked={auto}
                  onChange={(event) => setAuto(event.target.checked)}
                />
                Choose it for me
              </label>
              {!auto && (
                <Input
                  id="brandForeground"
                  name="brandForeground"
                  value={custom}
                  onChange={(event) => setCustom(event.target.value)}
                  className="h-11"
                />
              )}
            </div>
          </div>

          <p className="text-sm text-muted-foreground">
            Button text contrast {ratio.toFixed(1)}:1
          </p>
          {ratio < 4.5 && (
            <p role="alert" className="text-sm text-destructive">
              This text is hard to read on this colour. Aim for 4.5:1 or more.
            </p>
          )}
          {contrast(valid.neutral, valid.background) < 4.5 && (
            <p role="alert" className="text-sm text-destructive">
              The neutral colour is too close to the background. Page text will
              be hard to see.
            </p>
          )}
          {contrast(valid.primary, valid.background) < 3 && (
            <p role="alert" className="text-sm text-destructive">
              The primary colour is too close to the background. Buttons will be
              hard to see.
            </p>
          )}
        </fieldset>

        <div className="flex flex-col gap-3">
          <p className="font-medium">Look</p>
          <p className="text-sm text-muted-foreground">
            Grouped by the part of the site. Click a heading to close or open
            its group.
          </p>
          <details open className="group overflow-hidden rounded-lg border">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 bg-zinc-200 px-3 font-semibold text-foreground hover:bg-zinc-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 [&::-webkit-details-marker]:hidden">
              {"Fonts and shapes"}
              <ChevronDown
                aria-hidden
                className="size-5 transition-transform group-open:rotate-180"
              />
            </summary>
            <div className="grid gap-4 border-t p-3 sm:grid-cols-2 xl:grid-cols-1">
              <Choice
                name="font"
                label="Text font"
                value={look.font}
                onChange={(font) => setLook({ ...look, font })}
                options={[
                  ["sans", "Modern (sans)"],
                  ["serif", "Classic (serif)"],
                  ["rounded", "Friendly (rounded)"],
                  ["titillium", "Titillium (Classic)"],
                ]}
              />
              <Choice
                name="headingFont"
                label="Heading font"
                value={look.headingFont}
                onChange={(headingFont) => setLook({ ...look, headingFont })}
                options={[
                  ["match", "Same as the text"],
                  ["sans", "Modern (sans)"],
                  ["serif", "Classic (serif)"],
                  ["rounded", "Friendly (rounded)"],
                  ["display", "Bold capitals"],
                ]}
              />
              <Choice
                name="radius"
                label="Corners"
                value={look.radius}
                onChange={(radius) => setLook({ ...look, radius })}
                options={[
                  ["none", "Square"],
                  ["sm", "Slightly round"],
                  ["md", "Round"],
                  ["lg", "Very round"],
                ]}
              />
              <Choice
                name="buttonShape"
                label="Button shape"
                value={look.buttonShape}
                onChange={(buttonShape) => setLook({ ...look, buttonShape })}
                options={[
                  ["match", "Same as the corners"],
                  ["pill", "Fully round (pill)"],
                ]}
              />
              <Choice
                name="buttonStyle"
                label="Main buttons"
                value={look.buttonStyle}
                onChange={(buttonStyle) => setLook({ ...look, buttonStyle })}
                options={[
                  ["filled", "Filled with the primary colour"],
                  ["outline", "Outline only"],
                ]}
              />
              <Choice
                name="spacing"
                label="Spacing"
                value={look.spacing}
                onChange={(spacing) => setLook({ ...look, spacing })}
                options={[
                  ["normal", "Normal"],
                  ["compact", "Compact"],
                  ["airy", "Airy"],
                ]}
              />
            </div>
          </details>
          <details open className="group overflow-hidden rounded-lg border">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 bg-zinc-200 px-3 font-semibold text-foreground hover:bg-zinc-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 [&::-webkit-details-marker]:hidden">
              {"Top bar and menu"}
              <ChevronDown
                aria-hidden
                className="size-5 transition-transform group-open:rotate-180"
              />
            </summary>
            <div className="grid gap-4 border-t p-3 sm:grid-cols-2 xl:grid-cols-1">
              <Choice
                name="topBar"
                label="Thin bar above the menu"
                value={look.topBar}
                onChange={(topBar) => setLook({ ...look, topBar })}
                options={[
                  ["show", "Show the address and phone"],
                  ["hide", "Hide it"],
                ]}
              />
              <Choice
                name="topBarContent"
                label="What the top bar shows"
                value={look.topBarContent}
                onChange={(topBarContent) =>
                  setLook({ ...look, topBarContent })
                }
                options={[
                  ["both", "Address and phone"],
                  ["address", "Address only"],
                  ["phone", "Phone only"],
                  ["none", "Only my own message"],
                ]}
              />
              <Choice
                name="topBarAlign"
                label="Where the top bar text sits"
                value={look.topBarAlign}
                onChange={(topBarAlign) => setLook({ ...look, topBarAlign })}
                options={[
                  ["spread", "Spread: left and right"],
                  ["left", "Left"],
                  ["center", "Centre"],
                  ["right", "Right"],
                ]}
              />
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="topBarText">Your own top bar message</Label>
                <Input
                  id="topBarText"
                  name="topBarText"
                  value={barText}
                  maxLength={80}
                  onChange={(event) => setBarText(event.target.value)}
                  className="h-11"
                />
                <p className="text-xs text-muted-foreground">
                  Optional, for example your opening days. Leave it empty for no
                  message. With nothing to show, the bar is hidden.
                </p>
              </div>
              <Choice
                name="headerStyle"
                label="Menu"
                value={look.headerStyle}
                onChange={(headerStyle) => setLook({ ...look, headerStyle })}
                options={[
                  ["standard", "Logo left, menu right"],
                  ["centered", "Logo in the middle"],
                  ["overlay", "See-through over the top photo"],
                  [
                    "classic",
                    "Black band with contact details, menu bar below",
                  ],
                ]}
              />
              <Choice
                name="menuStyle"
                label="Menu links"
                value={look.menuStyle}
                onChange={(menuStyle) => setLook({ ...look, menuStyle })}
                options={[
                  ["flat", "One row of links"],
                  ["grouped", "Grouped in dropdowns"],
                ]}
              />
              <Choice
                name="floatingDock"
                label="Side buttons"
                value={look.floatingDock}
                onChange={(floatingDock) => setLook({ ...look, floatingDock })}
                options={[
                  ["hide", "Do not show"],
                  ["show", "Left side, in the middle"],
                  ["bottomLeft", "Bottom left corner"],
                  ["bottomRight", "Bottom right corner"],
                ]}
              />
            </div>
          </details>
          <details open className="group overflow-hidden rounded-lg border">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 bg-zinc-200 px-3 font-semibold text-foreground hover:bg-zinc-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 [&::-webkit-details-marker]:hidden">
              {"Top of the home page"}
              <ChevronDown
                aria-hidden
                className="size-5 transition-transform group-open:rotate-180"
              />
            </summary>
            <div className="grid gap-4 border-t p-3 sm:grid-cols-2 xl:grid-cols-1">
              <Choice
                name="heroLayout"
                label="Top section of the home page"
                value={look.heroLayout}
                onChange={(heroLayout) => setLook({ ...look, heroLayout })}
                options={[
                  ["split", "Headline on the left"],
                  ["centered", "Centred headline"],
                  ["compact", "Small and simple"],
                  ["full", "Full screen, centred"],
                  ["halves", "Two halves: text and photo"],
                  ["search", "Small, with a wide search"],
                ]}
              />
              <Choice
                name="heroTextPosition"
                label="Where the headline sits"
                value={look.heroTextPosition}
                onChange={(heroTextPosition) =>
                  setLook({ ...look, heroTextPosition })
                }
                options={[
                  ["auto", "Automatic (follows the top section)"],
                  ["top-left", "On the picture: top left"],
                  ["top", "On the picture: top"],
                  ["top-right", "On the picture: top right"],
                  ["left", "On the picture: left"],
                  ["center", "On the picture: centre"],
                  ["right", "On the picture: right"],
                  ["bottom-left", "On the picture: bottom left"],
                  ["bottom", "On the picture: bottom"],
                  ["bottom-right", "On the picture: bottom right"],
                  ["below", "Under the picture"],
                ]}
              />
              <Choice
                name="heroSearchPosition"
                label="Where the search box sits"
                value={look.heroSearchPosition}
                onChange={(heroSearchPosition) =>
                  setLook({ ...look, heroSearchPosition })
                }
                options={[
                  ["auto", "Automatic (with the headline)"],
                  ["top-left", "On the picture: top left"],
                  ["top", "On the picture: top"],
                  ["top-right", "On the picture: top right"],
                  ["left", "On the picture: left"],
                  ["center", "On the picture: centre"],
                  ["right", "On the picture: right"],
                  ["bottom-left", "On the picture: bottom left"],
                  ["bottom", "On the picture: bottom"],
                  ["bottom-right", "On the picture: bottom right"],
                  ["below", "Under the picture"],
                ]}
              />
              <Choice
                name="heroPosition"
                label="Part of the top photo to keep in view"
                value={look.heroPosition}
                onChange={(heroPosition) => setLook({ ...look, heroPosition })}
                options={[
                  ["center", "Centre"],
                  ["top", "Top"],
                  ["bottom", "Bottom"],
                  ["left", "Left"],
                  ["right", "Right"],
                  ["top-left", "Top left"],
                  ["top-right", "Top right"],
                  ["bottom-left", "Bottom left"],
                  ["bottom-right", "Bottom right"],
                ]}
              />
              <Choice
                name="heroTint"
                label="Colour over the top photo"
                value={look.heroTint}
                onChange={(heroTint) => setLook({ ...look, heroTint })}
                options={[
                  ["dark", "Dark shade"],
                  ["brand", "Your primary colour"],
                ]}
              />
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="heroTintOpacity">
                  Strength of that colour
                  {look.heroTintOpacity !== null &&
                    ` (${look.heroTintOpacity}%)`}
                </Label>
                <label className="flex min-h-11 items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    className="size-5"
                    checked={look.heroTintOpacity === null}
                    onChange={(event) =>
                      setLook({
                        ...look,
                        heroTintOpacity: event.target.checked
                          ? null
                          : look.heroTint === "brand"
                            ? 85
                            : 60,
                      })
                    }
                  />
                  Automatic strength
                </label>
                {look.heroTintOpacity !== null && (
                  <>
                    <input
                      id="heroTintOpacity"
                      name="heroTintOpacity"
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={look.heroTintOpacity}
                      onChange={(event) =>
                        setLook({
                          ...look,
                          heroTintOpacity: Number(event.target.value),
                        })
                      }
                      className="h-11 w-full"
                    />
                    <p className="text-xs text-muted-foreground">
                      Lower shows more of the photo or video. Keep it high
                      enough to read the headline.
                    </p>
                  </>
                )}
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="heroTextOpacity">
                  Headline text over the top photo
                  {look.heroTextOpacity !== null &&
                    ` (${look.heroTextOpacity}%)`}
                </Label>
                <label className="flex min-h-11 items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    className="size-5"
                    checked={look.heroTextOpacity === null}
                    onChange={(event) =>
                      setLook({
                        ...look,
                        heroTextOpacity: event.target.checked ? null : 80,
                      })
                    }
                  />
                  Fully solid text
                </label>
                {look.heroTextOpacity !== null && (
                  <>
                    <input
                      id="heroTextOpacity"
                      name="heroTextOpacity"
                      type="range"
                      min={20}
                      max={100}
                      step={5}
                      value={look.heroTextOpacity}
                      onChange={(event) =>
                        setLook({
                          ...look,
                          heroTextOpacity: Number(event.target.value),
                        })
                      }
                      className="h-11 w-full"
                    />
                    <p className="text-xs text-muted-foreground">
                      Lower makes the headline more see-through. Very low is
                      hard to read. The search box stays solid.
                    </p>
                  </>
                )}
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="heroSearchOpacity">
                  Search box over the top photo
                  {look.heroSearchOpacity !== null &&
                    ` (${look.heroSearchOpacity}%)`}
                </Label>
                <label className="flex min-h-11 items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    className="size-5"
                    checked={look.heroSearchOpacity === null}
                    onChange={(event) =>
                      setLook({
                        ...look,
                        heroSearchOpacity: event.target.checked ? null : 70,
                      })
                    }
                  />
                  Fully solid search box
                </label>
                {look.heroSearchOpacity !== null && (
                  <>
                    <input
                      id="heroSearchOpacity"
                      name="heroSearchOpacity"
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={look.heroSearchOpacity}
                      onChange={(event) =>
                        setLook({
                          ...look,
                          heroSearchOpacity: Number(event.target.value),
                        })
                      }
                      className="h-11 w-full"
                    />
                    <p className="text-xs text-muted-foreground">
                      Lower makes the box behind the search more see-through.
                      The fields and the button stay solid.
                    </p>
                  </>
                )}
              </div>
            </div>
          </details>
          <details open className="group overflow-hidden rounded-lg border">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 bg-zinc-200 px-3 font-semibold text-foreground hover:bg-zinc-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 [&::-webkit-details-marker]:hidden">
              {"Car cards"}
              <ChevronDown
                aria-hidden
                className="size-5 transition-transform group-open:rotate-180"
              />
            </summary>
            <div className="grid gap-4 border-t p-3 sm:grid-cols-2 xl:grid-cols-1">
              <Choice
                name="cardStyle"
                label="Car cards"
                value={look.cardStyle}
                onChange={(cardStyle) => setLook({ ...look, cardStyle })}
                options={[
                  ["outline", "Thin border"],
                  ["shadow", "Soft shadow"],
                  ["flat", "Flat, no border"],
                ]}
              />
              <Choice
                name="cardLayout"
                label="Car card layout"
                value={look.cardLayout}
                onChange={(cardLayout) => setLook({ ...look, cardLayout })}
                options={[
                  ["standard", "Photo on top, all buttons"],
                  ["overlay", "Large photo with the name on it"],
                  ["compact", "Small, one button"],
                  ["list", "Wide rows, photo on the left"],
                ]}
              />
              <Choice
                name="inventoryView"
                label="Inventory page starts with"
                value={look.inventoryView}
                onChange={(inventoryView) =>
                  setLook({ ...look, inventoryView })
                }
                options={[
                  ["grid", "A grid of cards"],
                  ["list", "A list with the details of each car"],
                ]}
              />
              <Choice
                name="carPageLayout"
                label="Car page layout"
                value={look.carPageLayout}
                onChange={(carPageLayout) =>
                  setLook({ ...look, carPageLayout })
                }
                options={[
                  ["standard", "Photos and price side by side"],
                  ["classic", "Photo grid, detail tiles, price box"],
                ]}
              />
              <Choice
                name="cardRatio"
                label="Car photo shape"
                value={look.cardRatio}
                onChange={(cardRatio) => setLook({ ...look, cardRatio })}
                options={[
                  ["4:3", "Standard (4:3)"],
                  ["16:9", "Wide (16:9)"],
                  ["1:1", "Square"],
                ]}
              />
              <Choice
                name="columns"
                label="Cars per row (wide screens)"
                value={look.columns}
                onChange={(columns) => setLook({ ...look, columns })}
                options={[
                  ["2", "2"],
                  ["3", "3"],
                  ["4", "4"],
                ]}
              />
            </div>
          </details>
          <details open className="group overflow-hidden rounded-lg border">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 bg-zinc-200 px-3 font-semibold text-foreground hover:bg-zinc-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 [&::-webkit-details-marker]:hidden">
              {"Car filters"}
              <ChevronDown
                aria-hidden
                className="size-5 transition-transform group-open:rotate-180"
              />
            </summary>
            <div className="grid gap-4 border-t p-3 sm:grid-cols-2 xl:grid-cols-1">
              <Choice
                name="filterStyle"
                label="Car filters: look"
                value={look.filterStyle}
                onChange={(filterStyle) => setLook({ ...look, filterStyle })}
                options={[
                  ["list", "Plain list with tick boxes"],
                  ["card", "Inside a card"],
                  ["boxes", "Each group in its own box"],
                  ["chips", "Round buttons (chips)"],
                  ["dropdowns", "Dropdowns above the cars"],
                ]}
              />
              <Choice
                name="filterPlace"
                label="Car filters: place"
                value={look.filterPlace}
                onChange={(filterPlace) => setLook({ ...look, filterPlace })}
                options={[
                  ["left", "Left of the cars"],
                  ["right", "Right of the cars"],
                  ["top", "Above the cars"],
                ]}
              />
            </div>
          </details>
          <details open className="group overflow-hidden rounded-lg border">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 bg-zinc-200 px-3 font-semibold text-foreground hover:bg-zinc-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 [&::-webkit-details-marker]:hidden">
              {"Sections and footer"}
              <ChevronDown
                aria-hidden
                className="size-5 transition-transform group-open:rotate-180"
              />
            </summary>
            <div className="grid gap-4 border-t p-3 sm:grid-cols-2 xl:grid-cols-1">
              <Choice
                name="sectionStyle"
                label="Sections"
                value={look.sectionStyle}
                onChange={(sectionStyle) => setLook({ ...look, sectionStyle })}
                options={[
                  ["bands", "Some with a tinted band"],
                  ["plain", "All plain"],
                  ["slanted", "Slanted edges"],
                ]}
              />
              <Choice
                name="sectionBackground"
                label="Section backgrounds"
                value={sections.sectionBackground}
                onChange={(sectionBackground) =>
                  setSections({ ...sections, sectionBackground })
                }
                options={[
                  ["theme", "The theme's own"],
                  ["single", "One colour"],
                  ["alternate", "Two colours, taking turns"],
                ]}
              />
              {sections.sectionBackground !== "theme" &&
                (
                  [
                    ["sectionColourA", "First section colour"],
                    ...(sections.sectionBackground === "alternate"
                      ? [["sectionColourB", "Second section colour"]]
                      : []),
                  ] as Array<["sectionColourA" | "sectionColourB", string]>
                ).map(([key, label]) => (
                  <div key={key} className="flex flex-col gap-1.5">
                    <Label htmlFor={key}>{label}</Label>
                    <div className="flex gap-2">
                      <input
                        type="color"
                        aria-label={`Pick the ${label.toLowerCase()}`}
                        value={sections[key]}
                        onChange={(event) =>
                          setSections({
                            ...sections,
                            [key]: event.target.value,
                          })
                        }
                        className="h-11 w-14 rounded border"
                      />
                      <Input
                        id={key}
                        value={sections[key]}
                        onChange={(event) =>
                          setSections({
                            ...sections,
                            [key]: event.target.value,
                          })
                        }
                        className="h-11"
                      />
                    </div>
                  </div>
                ))}
              {sections.sectionBackground !== "theme" && (
                <p className="text-xs text-muted-foreground sm:col-span-2 xl:col-span-1">
                  The text colour switches by itself so it stays easy to read. A
                  section can have its own colour in Settings, Home page.
                </p>
              )}
              {/* sent with the form even while the colour boxes are hidden */}
              <input
                type="hidden"
                name="sectionColourA"
                value={
                  sections.sectionBackground === "theme"
                    ? (theme.sectionColourA ?? "")
                    : sections.sectionColourA
                }
              />
              <input
                type="hidden"
                name="sectionColourB"
                value={
                  sections.sectionBackground === "alternate"
                    ? sections.sectionColourB
                    : (theme.sectionColourB ?? "")
                }
              />
              <Choice
                name="motion"
                label="Motion"
                value={motion}
                onChange={setMotion}
                options={[
                  ["off", "Off"],
                  ["subtle", "Subtle: fade in on scroll, lift on hover"],
                  [
                    "lively",
                    "Lively: also a slow zoom and moving featured cars",
                  ],
                ]}
              />
              <p className="text-xs text-muted-foreground sm:col-span-2 xl:col-span-1">
                Visitors who turned motion down on their phone or computer
                always see a still site.
              </p>
              <Choice
                name="headingStyle"
                label="Section headings"
                value={look.headingStyle}
                onChange={(headingStyle) => setLook({ ...look, headingStyle })}
                options={[
                  ["bar", "Left, with a colour bar"],
                  ["plain", "Left, no bar"],
                  ["centered", "Centred"],
                ]}
              />
              <Choice
                name="headingTone"
                label="Section heading words"
                value={look.headingTone}
                onChange={(headingTone) => setLook({ ...look, headingTone })}
                options={[
                  ["plain", "As written"],
                  ["twoTone", "Capitals, last word in the primary colour"],
                ]}
              />
              <Choice
                name="bodyStyleLook"
                label="Search by body style"
                value={look.bodyStyleLook}
                onChange={(bodyStyleLook) =>
                  setLook({ ...look, bodyStyleLook })
                }
                options={[
                  ["tiles", "Tiles"],
                  ["drawings", "Car drawings"],
                ]}
              />
              <Choice
                name="featuredLayout"
                label="Featured cars"
                value={look.featuredLayout}
                onChange={(featuredLayout) =>
                  setLook({ ...look, featuredLayout })
                }
                options={[
                  ["grid", "A grid"],
                  ["carousel", "A carousel with arrows"],
                ]}
              />
              <Choice
                name="reviewsLayout"
                label="Reviews on the home page"
                value={look.reviewsLayout}
                onChange={(reviewsLayout) =>
                  setLook({ ...look, reviewsLayout })
                }
                options={[
                  ["grid", "A grid"],
                  ["carousel", "A strip that moves by itself"],
                ]}
              />
              <Choice
                name="aboutStyle"
                label="About section"
                value={look.aboutStyle}
                onChange={(aboutStyle) => setLook({ ...look, aboutStyle })}
                options={[
                  ["band", "A coloured band"],
                  ["photoPanel", "On a photo, with a dark panel"],
                ]}
              />
              <Choice
                name="visitContent"
                label="Visit us section: what it shows"
                value={look.visitContent}
                onChange={(visitContent) => setLook({ ...look, visitContent })}
                options={[
                  ["all", "Address, hours and map"],
                  ["map", "Map only"],
                  ["mapAddress", "Map and address, no hours"],
                  ["details", "Address and hours, no map"],
                ]}
              />
              <Choice
                name="visitMapPlace"
                label="Visit us section: where the map sits"
                value={look.visitMapPlace}
                onChange={(visitMapPlace) =>
                  setLook({ ...look, visitMapPlace })
                }
                options={[
                  ["right", "Right of the details"],
                  ["left", "Left of the details"],
                  ["top", "Above the details"],
                  ["bottom", "Below the details"],
                ]}
              />
              <Choice
                name="visitMapSize"
                label="Visit us section: map width on its own row"
                value={look.visitMapSize}
                onChange={(visitMapSize) => setLook({ ...look, visitMapSize })}
                options={[
                  ["normal", "Medium, in the middle"],
                  ["wide", "As wide as the page content"],
                  ["full", "Edge to edge of the screen"],
                ]}
              />
              <Choice
                name="footerStyle"
                label="Footer"
                value={look.footerStyle}
                onChange={(footerStyle) => setLook({ ...look, footerStyle })}
                options={[
                  ["columns", "Two columns"],
                  ["centered", "Centred"],
                  ["four", "Four columns with headings"],
                  ["minimal", "One slim row"],
                ]}
              />
              <Choice
                name="footerTone"
                label="Footer colour"
                value={look.footerTone}
                onChange={(footerTone) => setLook({ ...look, footerTone })}
                options={[
                  ["secondary", "Your secondary colour"],
                  ["primary", "Your primary colour"],
                  ["plain", "Same as the page"],
                ]}
              />
              <Choice
                name="footerHours"
                label="Opening hours in the footer"
                value={look.footerHours}
                onChange={(footerHours) => setLook({ ...look, footerHours })}
                options={[
                  ["hide", "Do not show"],
                  ["show", "Show"],
                ]}
              />
              <Choice
                name="footerSocials"
                label="Social links in the footer"
                value={look.footerSocials}
                onChange={(footerSocials) =>
                  setLook({ ...look, footerSocials })
                }
                options={[
                  ["text", "Icons"],
                  ["buttons", "Icons in circles"],
                  ["hide", "Do not show"],
                ]}
              />
              <Choice
                name="footerAddressBar"
                label="Address strip (above the map, or above the footer)"
                value={look.footerAddressBar}
                onChange={(footerAddressBar) =>
                  setLook({ ...look, footerAddressBar })
                }
                options={[
                  ["hide", "Do not show"],
                  ["show", "Show"],
                ]}
              />
            </div>
          </details>
        </div>
      </div>

      <div
        data-preview-scroll
        className="flex flex-col gap-3 *:shrink-0 xl:sticky xl:top-36 xl:max-h-[calc(100vh-10rem)] xl:overflow-y-auto"
      >
        <p className="font-medium">Preview</p>
        <ThemePreview
          theme={preview}
          foreground={foreground}
          logoUrl={logoUrl}
          heroUrl={heroUrl}
          focus={focus}
        />
        <p className="text-sm text-muted-foreground">
          Nothing changes on your site until you press Save.
        </p>
      </div>
    </div>
  );
}

function Choice<Value extends string>({
  name,
  label,
  value,
  onChange,
  options,
}: {
  name: string;
  label: string;
  value: Value;
  onChange: (value: Value) => void;
  options: Array<[Value, string]>;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={name}>{label}</Label>
      <select
        id={name}
        name={name}
        value={value}
        onChange={(event) => onChange(event.target.value as Value)}
        className={cn(selectClass)}
      >
        {options.map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
    </div>
  );
}
