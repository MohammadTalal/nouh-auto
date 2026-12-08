"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { AboutBlock } from "@/components/site/AboutBlock";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { whiteTextContrast } from "@/lib/site/about";
import { siteClasses } from "@/lib/theme/layout";
import { paletteVars } from "@/lib/theme/palette";
import { cn } from "@/lib/utils";
import {
  aboutFormSchema,
  isAboutLink,
  MAX_ABOUT_OVERLAY,
  type AboutForm,
} from "@/lib/validation/about";
import type { Theme } from "@/lib/validation/dealer-settings";

const selectClass =
  "h-11 w-full rounded-lg border border-input bg-background px-3 text-sm";
const READABLE = 4.5;

function Select<Value extends string>({
  id,
  label,
  value,
  onChange,
  options,
}: {
  id: string;
  label: string;
  value: Value;
  onChange: (value: Value) => void;
  options: Array<[Value, string]>;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value as Value)}
        className={selectClass}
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

// reads a small copy of the picture, to check white text on it
function usePixels(url: string | null) {
  const [pixels, setPixels] = useState<Uint8ClampedArray | null>(null);
  useEffect(() => {
    if (!url) return;
    let live = true;
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 80;
        canvas.height = 50;
        const context = canvas.getContext("2d");
        context?.drawImage(image, 0, 0, canvas.width, canvas.height);
        const data = context?.getImageData(0, 0, canvas.width, canvas.height);
        if (live && data) setPixels(data.data);
      } catch {
        // the picture could not be read; no warning is shown
      }
    };
    image.src = url;
    return () => {
      live = false;
    };
  }, [url]);
  return url ? pixels : null;
}

// Settings > Home page > About (SPEC 28): title, text, button and picture,
// with a live preview drawn by the same component as the site.
export function AboutEditor({
  initial,
  text: initialText,
  photoUrl,
  dealerName,
  aboutPage,
  theme,
}: {
  initial: AboutForm;
  text: string;
  photoUrl: string | null;
  dealerName: string;
  aboutPage: boolean;
  theme: Theme;
}) {
  const [value, setValue] = useState(initial);
  const [text, setText] = useState(initialText);
  const set = (patch: Partial<AboutForm>) => setValue({ ...value, ...patch });
  const pixels = usePixels(value.layout === "background" ? photoUrl : null);

  const contrast = pixels ? whiteTextContrast(pixels, value.overlay) : null;
  // the lightest darkening that makes the text readable, if any does
  const enough = pixels
    ? Array.from(
        { length: MAX_ABOUT_OVERLAY / 5 + 1 },
        (_, step) => step * 5,
      ).find((overlay) => whiteTextContrast(pixels, overlay) >= READABLE)
    : undefined;
  const linkOk = isAboutLink(value.buttonHref.trim());
  const valid = aboutFormSchema.safeParse(value).success;
  const sideways = value.layout === "left" || value.layout === "right";
  const { vars, dark } = paletteVars(theme);

  return (
    <fieldset className="flex flex-col gap-4 rounded-lg border p-4">
      <legend className="px-1 font-medium">About section</legend>
      <input type="hidden" name="about" value={JSON.stringify(value)} />

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="aboutTitle">Title</Label>
        <Input
          id="aboutTitle"
          value={value.title}
          maxLength={120}
          onChange={(event) => set({ title: event.target.value })}
          placeholder={`About ${dealerName}`}
          className="h-11"
        />
        <p className="text-sm text-muted-foreground">
          Put ** around a word to show it in your accent colour, for example:
          About {dealerName.split(" ")[0]} **Auto**.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex min-h-11 items-center gap-3 text-sm">
          <input
            type="checkbox"
            className="size-5"
            checked={value.accentLine}
            onChange={(event) => set({ accentLine: event.target.checked })}
          />
          Short accent line above the title
        </label>
        <Select
          id="aboutTitleAlign"
          label="Title alignment"
          value={value.titleAlign}
          onChange={(titleAlign) => set({ titleAlign })}
          options={[
            ["left", "Left"],
            ["center", "Center"],
            ["right", "Right"],
          ]}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="aboutBlurb">About text</Label>
        <textarea
          id="aboutBlurb"
          name="aboutBlurb"
          rows={6}
          maxLength={2000}
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="w-full rounded-lg border border-input bg-background p-3 text-sm"
        />
        <p className="text-sm text-muted-foreground">
          Leave an empty line between paragraphs. With no text the section is
          hidden.
        </p>
      </div>

      <label className="flex min-h-11 items-center gap-3 text-sm">
        <input
          type="checkbox"
          className="size-5"
          checked={value.buttonShow}
          onChange={(event) => set({ buttonShow: event.target.checked })}
        />
        Show a button
      </label>
      {value.buttonShow && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="aboutButtonLabel">Button label</Label>
            <Input
              id="aboutButtonLabel"
              value={value.buttonLabel}
              maxLength={40}
              placeholder="More about us"
              onChange={(event) => set({ buttonLabel: event.target.value })}
              className="h-11"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="aboutButtonHref">Button link</Label>
            <Input
              id="aboutButtonHref"
              value={value.buttonHref}
              maxLength={300}
              placeholder="/about"
              aria-invalid={!linkOk}
              aria-describedby="aboutButtonHrefHint"
              onChange={(event) => set({ buttonHref: event.target.value })}
              className="h-11"
            />
            <p
              id="aboutButtonHrefHint"
              className={cn(
                "text-sm",
                linkOk ? "text-muted-foreground" : "text-destructive",
              )}
            >
              {linkOk
                ? "A page on your site like /inventory, or a link starting https://. Empty: your About page."
                : "Use a page like /about or a link starting https://"}
            </p>
          </div>
        </div>
      )}

      <Select
        id="aboutLayout"
        label="Picture"
        value={value.layout}
        onChange={(layout) => set({ layout })}
        options={[
          ["left", "Picture left, text right"],
          ["right", "Picture right, text left"],
          ["background", "Picture behind the text"],
          ["none", "No picture"],
        ]}
      />
      {value.layout !== "none" && !photoUrl && (
        <p className="text-sm text-muted-foreground">
          Upload the picture under “About section picture” below. Until then the
          text shows on its own.
        </p>
      )}
      {sideways && (
        <div className="grid gap-4 sm:grid-cols-3">
          <Select
            id="aboutPhotoWidth"
            label="Picture width"
            value={value.photoWidth}
            onChange={(photoWidth) => set({ photoWidth })}
            options={[
              ["30", "30%"],
              ["40", "40%"],
              ["50", "50%"],
            ]}
          />
          <Select
            id="aboutCorners"
            label="Corners"
            value={value.corners}
            onChange={(corners) => set({ corners })}
            options={[
              ["square", "Square"],
              ["rounded", "Rounded"],
            ]}
          />
          <Select
            id="aboutAlign"
            label="Line up with the text"
            value={value.align}
            onChange={(align) => set({ align })}
            options={[
              ["top", "Top"],
              ["center", "Center"],
              ["bottom", "Bottom"],
            ]}
          />
        </div>
      )}
      {value.layout === "background" && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              id="aboutFocus"
              label="Keep in view"
              value={value.focus}
              onChange={(focus) => set({ focus })}
              options={[
                ["center", "Center"],
                ["top", "Top"],
                ["bottom", "Bottom"],
                ["left", "Left"],
                ["right", "Right"],
              ]}
            />
            <Select
              id="aboutHeight"
              label="Section height"
              value={value.height}
              onChange={(height) => set({ height })}
              options={[
                ["auto", "Fit the text"],
                ["medium", "Medium"],
                ["tall", "Tall"],
              ]}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="aboutOverlay">
              Darken the picture: {value.overlay}%
            </Label>
            <input
              id="aboutOverlay"
              type="range"
              min={0}
              max={MAX_ABOUT_OVERLAY}
              step={5}
              value={value.overlay}
              onChange={(event) => set({ overlay: Number(event.target.value) })}
              className="h-11 w-full accent-brand"
            />
            {contrast !== null && contrast < READABLE && (
              <p role="status" className="text-sm font-medium text-destructive">
                White text is hard to read on this picture (
                {contrast.toFixed(1)}:1, it needs 4.5:1).{" "}
                {enough !== undefined
                  ? `Darken it to ${enough}% or more.`
                  : "Pick a darker picture."}
              </p>
            )}
          </div>
        </>
      )}
      {value.layout !== "none" && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="aboutPhotoAlt">Describe the picture</Label>
          <Input
            id="aboutPhotoAlt"
            value={value.photoAlt}
            maxLength={200}
            placeholder="Our lot on a sunny day"
            onChange={(event) => set({ photoAlt: event.target.value })}
            className="h-11"
          />
          <p className="text-sm text-muted-foreground">
            Read out by screen readers. Leave empty if the picture is only for
            looks.
          </p>
        </div>
      )}
      {!valid && linkOk && (
        <p role="status" className="text-sm text-destructive">
          Some About settings are too long.
        </p>
      )}

      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium">Preview</p>
        <div
          aria-label="Preview of the About section"
          role="group"
          style={vars as CSSProperties}
          className={cn(
            "pointer-events-none overflow-hidden rounded-lg border bg-background text-foreground",
            siteClasses(theme, dark),
          )}
        >
          {text.trim() ? (
            <AboutBlock
              settings={value}
              text={text}
              photoUrl={photoUrl}
              dealerName={dealerName}
              aboutPage={aboutPage}
            />
          ) : (
            <p className="p-6 text-sm text-muted-foreground">
              Write some About text to see the section.
            </p>
          )}
        </div>
      </div>
    </fieldset>
  );
}
