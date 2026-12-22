"use client";

import { Check } from "lucide-react";
import type { UseFormRegisterReturn } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { SWATCH } from "@/lib/inventory/colours";
import { cn } from "@/lib/utils";
import { COLOURS } from "@/lib/validation/constants";

type Props = {
  legend: string;
  // the plain colour, one of the list, that the site's filters use
  colour: UseFormRegisterReturn;
  // the maker's own name for it, free text
  name: UseFormRegisterReturn;
  nameId: string;
  error?: string;
};

// Big swatches with their names: tap one. "Not set" clears it.
export function ColourPicker({ legend, colour, name, nameId, error }: Props) {
  const swatch = (value: string, label: string, background?: string) => (
    <label
      key={label}
      className="group flex w-16 cursor-pointer flex-col items-center gap-1"
    >
      <input type="radio" value={value} className="peer sr-only" {...colour} />
      <span
        aria-hidden="true"
        style={background ? { background } : undefined}
        className={cn(
          "relative flex size-11 items-center justify-center rounded-full border border-foreground/20 shadow-sm transition",
          "peer-checked:ring-2 peer-checked:ring-foreground peer-checked:ring-offset-2 peer-checked:ring-offset-background",
          "peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2",
          "group-hover:scale-105",
          // the check shows on the chosen swatch only
          "[&>svg]:hidden peer-checked:[&>svg]:block",
          !background && "bg-background",
        )}
      >
        {background ? (
          <Check className="size-5 rounded-full bg-background/90 p-0.5 text-foreground" />
        ) : (
          <>
            <span className="absolute h-0.5 w-8 rotate-45 rounded bg-muted-foreground/60" />
            <Check className="size-5 text-foreground" />
          </>
        )}
      </span>
      <span className="text-center text-xs leading-tight text-muted-foreground peer-checked:font-semibold peer-checked:text-foreground">
        {label}
      </span>
    </label>
  );

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1 text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-x-1 gap-y-3">
        {swatch("", "Not set")}
        {COLOURS.map((value) => swatch(value, value, SWATCH[value]))}
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex max-w-sm flex-col gap-1.5">
        <label htmlFor={nameId} className="text-sm">
          Exact colour name{" "}
          <span className="text-muted-foreground">
            (optional, e.g. Soul Red Crystal)
          </span>
        </label>
        <Input id={nameId} className="h-11" maxLength={40} {...name} />
      </div>
    </fieldset>
  );
}
