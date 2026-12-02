"use client";

import { Pin, PinOff, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ActionForm } from "@/components/admin/ActionForm";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/action-result";
import { MAX_FEATURED, type AdminReviewRow } from "@/lib/reviews";
import { cn } from "@/lib/utils";
import { Avatar, ManualReviewFields, Stars } from "./ReviewParts";

type Props = {
  rows: AdminReviewRow[];
  featuredIds: string[];
  actions: {
    setPublished: (
      ids: string[],
      published: boolean,
    ) => Promise<ActionResult<{ count: number }>>;
    setFeatured: (ids: string[]) => Promise<ActionResult>;
    save: (id: string | null, formData: FormData) => Promise<ActionResult>;
    remove: (id: string) => Promise<ActionResult>;
  };
};

const day = (date: string) =>
  new Intl.DateTimeFormat("en-CA", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));

// every review, with its publish switch; tick several to publish them at once
export function ReviewList({ rows, featuredIds, actions }: Props) {
  const router = useRouter();
  const [picked, setPicked] = useState<string[]>([]);
  const [message, setMessage] = useState<{ text: string; bad: boolean } | null>(
    null,
  );
  const [pending, startTransition] = useTransition();
  const selectable = rows.filter((row) => !row.removed);

  const run = (work: () => Promise<ActionResult<unknown>>, text: string) =>
    startTransition(async () => {
      const result = await work();
      setMessage(
        result.ok ? { text, bad: false } : { text: result.error, bad: true },
      );
      if (result.ok) router.refresh();
    });

  const bulk = (published: boolean) =>
    run(
      async () => {
        const result = await actions.setPublished(picked, published);
        if (result.ok) setPicked([]);
        return result;
      },
      published ? "Published." : "Hidden from the site.",
    );

  const toggleFeature = (row: AdminReviewRow) => {
    const featured = featuredIds.includes(row.id);
    if (!featured && featuredIds.length >= MAX_FEATURED) {
      setMessage({
        text: `Up to ${MAX_FEATURED} reviews can be on the home page.`,
        bad: true,
      });
      return;
    }
    run(
      () =>
        actions.setFeatured(
          featured
            ? featuredIds.filter((id) => id !== row.id)
            : [...featuredIds, row.id],
        ),
      featured ? "Taken off the home page." : "Added to the home page.",
    );
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted/50 p-2">
        <label className="flex min-h-11 items-center gap-2 px-2 text-sm">
          <input
            type="checkbox"
            className="size-5"
            checked={picked.length > 0 && picked.length === selectable.length}
            onChange={(event) =>
              setPicked(
                event.target.checked ? selectable.map((row) => row.id) : [],
              )
            }
          />
          Select all
        </label>
        <Button
          type="button"
          className="h-11 px-4"
          disabled={pending || picked.length === 0}
          onClick={() => bulk(true)}
        >
          Publish {picked.length > 0 ? `(${picked.length})` : ""}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="h-11 px-4"
          disabled={pending || picked.length === 0}
          onClick={() => bulk(false)}
        >
          Unpublish
        </Button>
        {message && (
          <p
            role={message.bad ? "alert" : "status"}
            className={cn(
              "text-sm",
              message.bad
                ? "text-destructive"
                : "text-emerald-700 dark:text-emerald-400",
            )}
          >
            {message.text}
          </p>
        )}
      </div>

      <ul className="flex flex-col gap-3">
        {rows.map((row) => {
          const featured = featuredIds.includes(row.id);
          return (
            <li
              key={row.id}
              data-review-row
              className={cn(
                "flex flex-col gap-3 rounded-lg border p-4",
                row.removed && "bg-muted/50",
              )}
            >
              <div className="flex flex-wrap items-start gap-3">
                {!row.removed && (
                  <input
                    type="checkbox"
                    className="mt-2 size-5"
                    aria-label={`Select the review by ${row.author}`}
                    checked={picked.includes(row.id)}
                    onChange={(event) =>
                      setPicked((now) =>
                        event.target.checked
                          ? [...now, row.id]
                          : now.filter((id) => id !== row.id),
                      )
                    }
                  />
                )}
                <Avatar review={row} />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <p className="font-medium">{row.author}</p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                    <Stars rating={row.rating} />
                    <span>{day(row.date)}</span>
                    <span className="rounded-full border px-2 py-0.5 text-xs font-semibold">
                      {row.source === "google"
                        ? "Google"
                        : row.label
                          ? `Added by hand · ${row.label}`
                          : "Added by hand"}
                    </span>
                    {row.removed && (
                      <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700 dark:bg-red-950 dark:text-red-300">
                        Removed on Google
                      </span>
                    )}
                    {featured && (
                      <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                        On the home page
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={row.isPublished}
                  aria-label={`Show the review by ${row.author} on the site`}
                  disabled={pending || row.removed}
                  onClick={() =>
                    run(
                      () => actions.setPublished([row.id], !row.isPublished),
                      row.isPublished ? "Hidden from the site." : "Published.",
                    )
                  }
                  className="flex min-h-11 items-center gap-2 text-sm disabled:opacity-50"
                >
                  <span
                    aria-hidden
                    className={cn(
                      "relative h-6 w-11 rounded-full transition-colors",
                      row.isPublished
                        ? "bg-emerald-600"
                        : "bg-zinc-300 dark:bg-zinc-600",
                    )}
                  >
                    <span
                      className={cn(
                        "absolute top-0.5 size-5 rounded-full bg-white shadow transition-transform",
                        row.isPublished ? "translate-x-5.5" : "translate-x-0.5",
                      )}
                    />
                  </span>
                  {row.isPublished ? "Published" : "Hidden"}
                </button>
              </div>

              <blockquote className="whitespace-pre-line">
                {row.body}
              </blockquote>
              {row.reply && (
                <details className="text-sm">
                  <summary className="flex min-h-11 cursor-pointer items-center text-muted-foreground">
                    Your reply on Google
                  </summary>
                  <p className="whitespace-pre-line rounded-lg bg-muted p-3">
                    {row.reply}
                  </p>
                </details>
              )}

              <div className="flex flex-wrap gap-2">
                {row.isPublished && !row.removed && (
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11 gap-2 px-3"
                    disabled={pending}
                    onClick={() => toggleFeature(row)}
                  >
                    {featured ? (
                      <PinOff aria-hidden className="size-4" />
                    ) : (
                      <Pin aria-hidden className="size-4" />
                    )}
                    {featured
                      ? "Take off the home page"
                      : "Feature on the home page"}
                  </Button>
                )}
                {row.source === "manual" && (
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-11 gap-2 px-3"
                    disabled={pending}
                    aria-label={`Delete the review by ${row.author}`}
                    onClick={() =>
                      run(() => actions.remove(row.id), "Deleted.")
                    }
                  >
                    <Trash2 aria-hidden className="size-4" />
                    Delete
                  </Button>
                )}
              </div>
              {row.source === "manual" && (
                <details>
                  <summary className="flex min-h-11 cursor-pointer items-center text-sm underline">
                    Edit this review
                  </summary>
                  <div className="pt-3">
                    <ActionForm
                      formKey="review"
                      action={actions.save.bind(null, row.id)}
                    >
                      <ManualReviewFields review={row} />
                    </ActionForm>
                  </div>
                </details>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
