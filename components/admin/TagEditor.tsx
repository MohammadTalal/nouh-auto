"use client";

import { X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  MAX_TAG_LENGTH,
  MAX_TAGS,
  TAG_SUGGESTIONS,
} from "@/lib/validation/vehicle";

type Props = {
  tags: string[];
  onChange: (tags: string[]) => void;
};

const has = (tags: string[], tag: string) =>
  tags.some((each) => each.toLowerCase() === tag.toLowerCase());

// Tags shown on the car's card and page, such as CERTIFIED: picked from the
// ideas or typed, one at a time.
export function TagEditor({ tags, onChange }: Props) {
  const [draft, setDraft] = useState("");
  const full = tags.length >= MAX_TAGS;

  const add = (value: string) => {
    const tag = value.replace(/\s+/g, " ").trim();
    if (!tag || full || has(tags, tag)) return;
    onChange([...tags, tag]);
    setDraft("");
  };

  return (
    <div className="flex flex-col gap-3">
      {tags.length > 0 && (
        <ul aria-label="Tags on this car" className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <li
              key={tag}
              className="flex items-center gap-1 rounded-md bg-brand py-1 pr-1 pl-3 text-sm font-semibold tracking-wide text-brand-foreground uppercase"
            >
              {tag}
              <button
                type="button"
                aria-label={`Remove the tag ${tag}`}
                className="flex size-9 items-center justify-center rounded hover:bg-black/15"
                onClick={() => onChange(tags.filter((each) => each !== tag))}
              >
                <X aria-hidden className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <Input
          aria-label="New tag"
          placeholder={full ? `At most ${MAX_TAGS} tags` : "Type a tag"}
          className="h-11 max-w-xs"
          maxLength={MAX_TAG_LENGTH}
          disabled={full}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            // Enter adds the tag instead of saving the form
            event.preventDefault();
            add(draft);
          }}
        />
        <Button
          type="button"
          variant="outline"
          className="h-11 px-4"
          disabled={full || !draft.trim()}
          onClick={() => add(draft)}
        >
          Add tag
        </Button>
      </div>
      {!full && (
        <div className="flex flex-wrap gap-2">
          {TAG_SUGGESTIONS.filter((tag) => !has(tags, tag)).map((tag) => (
            <Button
              key={tag}
              type="button"
              variant="outline"
              size="sm"
              className="h-11 px-3"
              onClick={() => add(tag)}
            >
              + {tag}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
