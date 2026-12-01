"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  contrastForeground,
  contrastRatio,
  type Theme,
} from "@/lib/validation/dealer-settings";

const HEX = /^#[0-9a-fA-F]{6}$/;
const selectClass =
  "h-11 w-full rounded-lg border border-input bg-background px-3 text-sm";

// colour fields with a live preview and a contrast warning under 4.5:1 (SPEC 12)
export function BrandingFields({ theme }: { theme: Theme }) {
  const [brand, setBrand] = useState(theme.brand);
  const [auto, setAuto] = useState(!theme.brandForeground);
  const [custom, setCustom] = useState(theme.brandForeground ?? "#ffffff");

  const validBrand = HEX.test(brand) ? brand : theme.brand;
  const foreground = auto
    ? contrastForeground(validBrand)
    : HEX.test(custom)
      ? custom
      : "#ffffff";
  const ratio = contrastRatio(validBrand, foreground);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="brand">Brand colour</Label>
          <div className="flex gap-2">
            <input
              type="color"
              aria-label="Pick the brand colour"
              value={validBrand}
              onChange={(event) => setBrand(event.target.value)}
              className="h-11 w-14 rounded border"
            />
            <Input
              id="brand"
              name="brand"
              value={brand}
              onChange={(event) => setBrand(event.target.value)}
              className="h-11"
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="brandForeground">
            Text colour on the brand colour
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

      <div className="flex flex-wrap items-center gap-3">
        <span
          style={{ backgroundColor: validBrand, color: foreground }}
          className="rounded-md px-4 py-2 font-medium"
        >
          Button preview
        </span>
        <span className="text-sm text-muted-foreground">
          Contrast {ratio.toFixed(1)}:1
        </span>
      </div>
      {ratio < 4.5 && (
        <p role="alert" className="text-sm text-destructive">
          This text is hard to read on this colour. Aim for 4.5:1 or more.
        </p>
      )}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="style">Site style</Label>
        <select
          id="style"
          name="style"
          defaultValue={theme.style}
          className={selectClass}
        >
          <option value="light">Light (white background)</option>
          <option value="dark">Dark (black background, bold headings)</option>
        </select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="radius">Corners</Label>
          <select
            id="radius"
            name="radius"
            defaultValue={theme.radius}
            className={selectClass}
          >
            <option value="none">Square</option>
            <option value="sm">Slightly round</option>
            <option value="md">Round</option>
            <option value="lg">Very round</option>
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="font">Font</Label>
          <select
            id="font"
            name="font"
            defaultValue={theme.font}
            className={selectClass}
          >
            <option value="sans">Modern (sans)</option>
            <option value="serif">Classic (serif)</option>
            <option value="rounded">Friendly (rounded)</option>
          </select>
        </div>
      </div>
    </div>
  );
}
